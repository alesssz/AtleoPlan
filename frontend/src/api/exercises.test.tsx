import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { fakeApi, ok } from '@/test/auth-helpers'
import { testExercise } from '@/test/exercise-helpers'
import { exerciseKeys, useCreateExercise, useDeleteExercise, useDeleteExercisePhoto, useUpdateExercise } from './exercises'
import { planKeys } from './plans'
import { progressKeys } from './progress'
import { sessionKeys } from './sessions'

/** A cache holding the answers that embed exercise 7, all fresh. */
function setUp() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const keys = {
    exercise: exerciseKeys.detail(7, 'en'),
    plan: planKeys.detail('plan-1', 'en'),
    workout: sessionKeys.detail('workout-1', 'en'),
    progress: progressKeys.records('en'),
  }
  for (const key of Object.values(keys)) queryClient.setQueryData(key, {})
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  const stale = (key: readonly unknown[]) => queryClient.getQueryState(key)?.isInvalidated
  return { keys, queryClient, stale, wrapper }
}

describe('a change to an exercise', () => {
  it('refreshes the plans, workouts and Progress that show it', async () => {
    fakeApi({ 'PATCH /api/exercises/7': () => ok(testExercise({ id: 7, name: 'Renamed' })) })
    const { keys, stale, wrapper } = setUp()
    const { result } = renderHook(() => useUpdateExercise(7), { wrapper })

    act(() => result.current.mutate({ name: 'Renamed' }))

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(stale(keys.exercise)).toBe(true)
    expect(stale(keys.plan)).toBe(true)
    expect(stale(keys.workout)).toBe(true)
    expect(stale(keys.progress)).toBe(true)
  })

  it('drops a deleted exercise in every language, and no other', async () => {
    fakeApi({})
    const { keys, queryClient, wrapper } = setUp()
    queryClient.setQueryData(exerciseKeys.detail(7, 'it'), {})
    queryClient.setQueryData(exerciseKeys.detail(70, 'en'), {})
    const { result } = renderHook(() => useDeleteExercise(7), { wrapper })

    act(() => result.current.mutate())

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(queryClient.getQueryData(keys.exercise)).toBeUndefined()
    expect(queryClient.getQueryData(exerciseKeys.detail(7, 'it'))).toBeUndefined()
    expect(queryClient.getQueryData(exerciseKeys.detail(70, 'en'))).toBeDefined()
  })

  it('refreshes them when one of its photos goes', async () => {
    fakeApi({})
    const { keys, stale, wrapper } = setUp()
    const { result } = renderHook(() => useDeleteExercisePhoto(7), { wrapper })

    act(() => result.current.mutate(21))

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(stale(keys.plan)).toBe(true)
    expect(stale(keys.workout)).toBe(true)
  })

  it('leaves them alone for a new exercise, which nothing uses yet', async () => {
    fakeApi({ 'POST /api/exercises': () => ok(testExercise({ id: 8 })) })
    const { keys, stale, wrapper } = setUp()
    const { result } = renderHook(() => useCreateExercise(), { wrapper })

    act(() => result.current.mutate({ name: 'New', logging_type: 'reps' }))

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(stale(keys.exercise)).toBe(true)
    expect(stale(keys.plan)).toBe(false)
  })
})
