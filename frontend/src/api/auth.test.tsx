import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fakeApi, signedInAs, testUser, visitor } from '@/test/auth-helpers'
import { ACCOUNT_DEFAULTS, authKeys, fetchCurrentUser, useCurrentUser, useSignedInUser, useUpdatePreferences, type User } from './auth'

/** A cache already holding the signed-in user, and its wrapper. */
function setUp(user: User) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  queryClient.setQueryData(authKeys.user, user)
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return { queryClient, wrapper }
}

describe('fetchCurrentUser', () => {
  it('answers null for a visitor', async () => {
    fakeApi({ 'GET /api/user': visitor })

    await expect(fetchCurrentUser()).resolves.toBeNull()
  })

  it('answers the user when signed in', async () => {
    fakeApi({ 'GET /api/user': signedInAs() })

    await expect(fetchCurrentUser()).resolves.toEqual(testUser)
  })

  it('does not take a server error for being signed out', async () => {
    fakeApi({ 'GET /api/user': { status: 500, body: {} } })

    await expect(fetchCurrentUser()).rejects.toMatchObject({ status: 500 })
  })

  it('does not take no connection for being signed out', async () => {
    fakeApi({ 'GET /api/user': 'network' })

    await expect(fetchCurrentUser()).rejects.toMatchObject({ status: 0 })
  })
})

describe('the signed-in user', () => {
  it('fills a preference a user kept from an older version lacks with its default', () => {
    // Saved on the phone before the countdown and the tones existed
    const older: Partial<User> = { ...testUser, default_rest_seconds: 120 }
    delete older.countdown_seconds
    delete older.timer_tone
    const { wrapper } = setUp(older as User)

    const { result } = renderHook(() => useSignedInUser(), { wrapper })

    expect(result.current.countdown_seconds).toBe(ACCOUNT_DEFAULTS.countdown_seconds)
    expect(result.current.timer_tone).toBe(ACCOUNT_DEFAULTS.timer_tone)
    // Its own values stay
    expect(result.current.default_rest_seconds).toBe(120)
  })

  it('keeps the same object while the user does not change, so effects that depend on it do not run again', () => {
    const { wrapper } = setUp(testUser)

    const { result, rerender } = renderHook(() => useCurrentUser().data, { wrapper })
    const first = result.current
    rerender()

    expect(result.current).toBe(first)
  })

  it('keeps the last user for the moment the session ends, before RequireAuth takes the screen away', () => {
    const { queryClient, wrapper } = setUp(testUser)
    const { result } = renderHook(() => useSignedInUser(), { wrapper })

    act(() => queryClient.setQueryData(authKeys.user, null))

    expect(result.current.id).toBe(testUser.id)
  })

  it('refuses to answer with no user: a screen outside RequireAuth', () => {
    const { wrapper } = setUp(null as unknown as User)
    // React reports the error thrown while rendering, which is the point here
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})

    expect(() => renderHook(() => useSignedInUser(), { wrapper })).toThrow('outside RequireAuth')
    quiet.mockRestore()
  })
})

describe('useUpdatePreferences', () => {
  it('shows the change at once, before the server answers', async () => {
    // The answer never arrives
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
    document.cookie = 'XSRF-TOKEN=token'
    const { queryClient, wrapper } = setUp(testUser)
    const { result } = renderHook(() => useUpdatePreferences(), { wrapper })

    act(() => result.current.mutate({ theme: 'light' }))

    await waitFor(() => expect(queryClient.getQueryData<User>(authKeys.user)?.theme).toBe('light'))
  })

  it('keeps both of two changes close together, whatever the answers say', async () => {
    // What the server has saved. The first request, the language's, is held
    // until finishFirst(), as on a slow network; the second carries both
    // changes, as both still wait on the phone
    const saved = { ...testUser }
    let finishFirst = () => {}
    let patches = 0
    const fake = vi.fn(async (_path: string, init?: RequestInit) => {
      if (init?.method === 'PATCH') {
        const change = JSON.parse(String(init.body)) as Partial<User>
        patches += 1
        if (patches === 1) {
          await new Promise<void>((resolve) => {
            finishFirst = resolve
          })
        }
        Object.assign(saved, change)
        return new Response(null, { status: 204 })
      }
      return new Response(JSON.stringify({ data: saved }), { status: 200 })
    })
    vi.stubGlobal('fetch', fake)
    document.cookie = 'XSRF-TOKEN=token'
    const { queryClient, wrapper } = setUp(testUser)
    // As the two pickers in Profile
    const language = renderHook(() => useUpdatePreferences(), { wrapper })
    const theme = renderHook(() => useUpdatePreferences(), { wrapper })

    act(() => language.result.current.mutate({ locale: 'it' }))
    act(() => theme.result.current.mutate({ theme: 'light' }))

    // The theme's request finishes first, while the language is not saved yet:
    // the screen must keep showing both choices
    await waitFor(() => expect(theme.result.current.isSuccess).toBe(true))
    expect(queryClient.getQueryData<User>(authKeys.user)).toMatchObject({ locale: 'it', theme: 'light' })

    // The last change to finish reads the user again
    await act(async () => finishFirst())
    await waitFor(() => expect(language.result.current.isSuccess).toBe(true))
    expect(queryClient.getQueryData<User>(authKeys.user)).toMatchObject({ locale: 'it', theme: 'light' })
    expect(saved).toMatchObject({ locale: 'it', theme: 'light' })
  })
})
