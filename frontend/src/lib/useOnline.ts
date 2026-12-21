import { onlineManager } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'

// Bound once: a function new at each render would have useSyncExternalStore
// unsubscribe and subscribe again every time
const subscribe = onlineManager.subscribe.bind(onlineManager)

/** Whether the browser has a network, as TanStack Query sees it. */
export function useOnline(): boolean {
  return useSyncExternalStore(subscribe, () => onlineManager.isOnline())
}
