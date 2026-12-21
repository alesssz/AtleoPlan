import { useSyncExternalStore } from 'react'
import { isServerReachable, subscribeToServer } from './http'
import { preferencesWaiting, subscribeToPendingPreferences } from './pending-preferences'
import { pendingSnapshot, sendProgress, subscribeToPending, subscribeToSendProgress } from './pending-sessions'
import { syncState, type SyncState } from './sync-state'
import { useOnline } from './useOnline'

/** The network, the server, the queues and the sending, each followed as it changes. */
export function useSyncState(): SyncState {
  const online = useOnline()
  const reachable = useSyncExternalStore(subscribeToServer, isServerReachable)
  const pending = useSyncExternalStore(subscribeToPending, pendingSnapshot)
  const progress = useSyncExternalStore(subscribeToSendProgress, sendProgress)
  const settings = useSyncExternalStore(subscribeToPendingPreferences, preferencesWaiting)
  return syncState(online, reachable, pending, progress, settings)
}
