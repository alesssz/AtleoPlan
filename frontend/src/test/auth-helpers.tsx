/*
 * Shared by the tests of signed-in screens: a fake API answering from a table,
 * and a page drawn with the app's providers. Tests never call a real server.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router'
import { isValidElement, type ReactNode } from 'react'
import { vi } from 'vitest'
import { authKeys, type User } from '@/api/auth'
import { RequireAuth } from '@/routes/RequireAuth'
import { RequireGuest } from '@/routes/RequireGuest'
import { ThemeProvider } from '@/theme/ThemeProvider'

/** A signed-in user for tests; `{ ...testUser, locale: 'it' }` changes a field. */
export const testUser: User = {
  id: 1,
  name: 'Ann',
  email: 'ann@example.com',
  email_verified: true,
  has_password: true,
  google: false,
  is_admin: false,
  admin_url: null,
  locale: 'en',
  theme: 'dark',
  weight_unit: 'kg',
  default_rest_seconds: 90,
  weight_step: '2.50',
  timer_sound: true,
  timer_tone: 'beeps',
  timer_tick: 'beep',
  timer_volume: 50,
  timer_vibration: true,
  countdown_seconds: 5,
  show_rpe: false,
}

export type FakeAnswers = Record<string, FakeAnswer | 'network' | (() => FakeAnswer)>

export interface FakeAnswer {
  status: number
  /** null sends none. */
  body?: unknown
}

/**
 * Replaces fetch() with a table of answers.
 *
 * The keys are 'METHOD /path', such as 'POST /api/auth/login'. A request with a
 * query string ('GET /api/exercises?page=2') uses its own key when the table has
 * one, otherwise the key of its path alone ('GET /api/exercises'). A path not in
 * the table answers 204, so a test only lists what it is about. A value can also be
 * a function, for an answer that changes between calls, or 'network' to fail as
 * when there is no connection.
 *
 * @returns the fake fetch, whose `mock.calls` tell what was sent
 */
export function fakeApi(table: FakeAnswers) {
  // A signed-in screen with passwords offered by default; a test of a
  // visitor, of no server or of Google only says so
  const answers: FakeAnswers = { 'GET /api/user': signedInAs(), 'GET /api/auth/options': passwordsOn, ...table }
  fakeAnswers = answers
  const fake = vi.fn(async (path: string, init?: RequestInit) => {
    const key = `${init?.method ?? 'GET'} ${path}`
    // The exact key, else the path's without the query string
    const entry = answers[key] ?? answers[key.split('?')[0] ?? key]
    const answer = typeof entry === 'function' ? entry() : entry
    if (answer === 'network') throw new TypeError('Failed to fetch')
    const { status, body = null } = answer ?? { status: 204 }
    // A 204 cannot have a body at all
    return new Response(status === 204 ? null : JSON.stringify(body), { status })
  })
  vi.stubGlobal('fetch', fake)
  return fake
}

/** GET /api/auth/options, as in development and as in production. */
export const passwordsOn: FakeAnswer = { status: 200, body: { passwords: true } }
export const passwordsOff: FakeAnswer = { status: 200, body: { passwords: false } }

/** A 200 as the backend wraps a resource: `{ data }`. */
export function ok(data: unknown): FakeAnswer {
  return { status: 200, body: { data } }
}

/**
 * The answer of GET /api/user for a signed-in user, as the backend wraps it.
 * @param user the user; testUser when not given
 */
export function signedInAs(user: User = testUser): FakeAnswer {
  return ok(user)
}

/**
 * Refreshes a query as a later visit would, and lets the page draw what came:
 * TanStack Query tells it on the next task.
 */
export async function refresh(queryClient: QueryClient, queryKey: readonly unknown[]) {
  await act(async () => {
    await queryClient.refetchQueries({ queryKey })
    await new Promise(resolve => setTimeout(resolve, 0))
  })
}

/** The answer of GET /api/user for a visitor. */
export const visitor: FakeAnswer = { status: 401, body: { message: 'Unauthenticated.' } }

/** The table of the latest fakeApi(), for renderRoutes(). */
let fakeAnswers: FakeAnswers = {}

/**
 * The user the fake API signs in, for the cache: none for a visitor, a
 * missing server, or an answer worked out at the call.
 */
function signedInUser(): User | null {
  const answer = fakeAnswers['GET /api/user']
  if (typeof answer !== 'object' || answer.status !== 200) return null
  return (answer.body as { data: User }).data
}

/** Whether the routes draw a guard, which must wait for the user itself. */
function hasGuard(routes: RouteObject[]): boolean {
  return routes.some(route => isGuard(route.element) || hasGuard(route.children ?? []))
}

function isGuard(element: ReactNode): boolean {
  return isValidElement(element) && (element.type === RequireAuth || element.type === RequireGuest)
}

/**
 * Renders routes with the app's providers: a fresh cache per test, retries off
 * so failures show at once, the theme, and a memory router.
 *
 * The user the fake API signs in is in the cache from the start, as
 * RequireAuth guarantees in the app: the signed-in screens read it as always
 * there (useSignedInUser), even drawn without the guard. GET /api/user is
 * still asked, as at a page's opening. Routes with a guard start with an
 * empty cache: what the guard does while it waits is what they test.
 *
 * @param routes the routes to draw, as in src/router.tsx
 * @returns Testing Library's result, the router, to read the current address,
 *   and the query client, to put data in the cache as if kept from earlier
 */
export function renderRoutes(routes: RouteObject[], initialPath: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const user = hasGuard(routes) ? null : signedInUser()
  if (user) queryClient.setQueryData(authKeys.user, user)
  const router = createMemoryRouter(routes, { initialEntries: [initialPath] })
  return {
    router,
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <RouterProvider router={router} />
        </ThemeProvider>
      </QueryClientProvider>,
    ),
  }
}

/**
 * What a call to the fake API sent as its JSON body.
 *
 * Only calls that sent a body count: a page that first reads an exercise
 * (GET, no body) and then saves it (PATCH) gives the PATCH's body.
 *
 * @param path the path to look for, such as '/api/auth/login'
 * @returns the decoded body of the first call to that path with a body
 */
export function sentBody(fake: ReturnType<typeof fakeApi>, path: string): unknown {
  const call = fake.mock.calls.find(([calledPath, init]) => calledPath === path && init?.body !== undefined)
  return JSON.parse(String(call?.[1]?.body))
}
