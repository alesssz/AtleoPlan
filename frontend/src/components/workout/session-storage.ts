/*
 * Workouts in localStorage, each user's: the one in progress (written after
 * every change) and the one just finished, for its summary. Those waiting to
 * be sent are the queue's (pending-sessions.ts).
 */
import type { SessionInput } from '@/api/sessions'
import { readOwned, writeOwned } from '@/lib/owned-storage'
import type { WorkoutOutcome } from '@/lib/pending-sessions'
import type { ActiveSession } from './workout-session'

/** The workout just finished, kept for its summary until Save or Delete. */
export interface FinishedWorkout {
  id: string
  /**
   * The workout itself, as it was at Finish: the exercises' names and
   * logging types, and last time's sets (`previous`), which the body sent
   * does not carry. The summary's list and comparison come from it.
   */
  session: ActiveSession
  /** Its body, as sent: the summary's numbers come from it, and Save sends it again with the feeling and the notes. */
  input: SessionInput
  /** What happened when it was sent at Finish. */
  outcome: WorkoutOutcome
}

const FINISHED_KEY = 'atleoplan.finishedSession'
const ACTIVE_KEY = 'atleoplan.activeSession'

/** The workout in progress on this device, or null. */
export function loadActiveSession(): ActiveSession | null {
  return readOwned<ActiveSession>(ACTIVE_KEY)
}

/** Replaces the workout in progress; null forgets it. */
export function storeActiveSession(session: ActiveSession | null): void {
  writeOwned(ACTIVE_KEY, session)
}

/** The workout just finished, waiting for its summary's Save or Delete, or null. */
export function loadFinished(): FinishedWorkout | null {
  return readOwned<FinishedWorkout>(FINISHED_KEY)
}

/** Replaces the workout just finished; null forgets it. */
export function storeFinished(finished: FinishedWorkout | null): void {
  writeOwned(FINISHED_KEY, finished)
}
