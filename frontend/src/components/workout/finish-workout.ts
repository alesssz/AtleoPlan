/*
 * Finishing a workout, shared by workout mode and the resume banner. The caller
 * then opens `/session/<id>/summary`.
 */
import type { QueryClient } from '@tanstack/react-query'
import { refreshWorkouts } from '@/api/sessions'
import type { WeightUnit } from '@/lib/format'
import { outcomeOf, sendPendingSessions } from '@/lib/pending-sessions'
import { addPending, storeActiveSession, storeFinished } from './session-storage'
import { toSessionInput, workoutReducer, type ActiveSession } from './workout-session'

/**
 * Finishes a workout, queues it, tries to send it, keeps it for the summary.
 * @returns the workout's id
 */
export async function finishWorkout(session: ActiveSession, unit: WeightUnit, queryClient: QueryClient): Promise<string> {
  // Queued before the workout in progress is forgotten, so nothing is lost
  // whatever happens to the request
  const finished = workoutReducer(session, { type: 'finish', now: new Date().toISOString() })
  const input = toSessionInput(finished, unit, new Date())
  addPending(finished.id, input)
  storeActiveSession(null)
  const report = await sendPendingSessions()
  void refreshWorkouts(queryClient)
  // Kept on the device: the summary needs no request, offline too
  storeFinished({ id: finished.id, session: finished, input, outcome: outcomeOf(report, finished.id) })
  return finished.id
}
