import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { usePrepareWorkouts } from './usePrepareWorkouts'

describe('usePrepareWorkouts', () => {
  it('follows the network with one subscription, however often it renders', () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
    const subscribe = vi.spyOn(onlineManager, 'subscribe')

    const { rerender } = renderHook(() => usePrepareWorkouts(undefined), { wrapper })
    rerender()
    rerender()

    expect(subscribe).toHaveBeenCalledTimes(1)
    subscribe.mockRestore()
  })
})
