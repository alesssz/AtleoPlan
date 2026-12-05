/* Past workouts as the API returns them, each field overridable. */
import type { ExerciseWorkout } from '@/api/progress'
import type { LoggedSet, SessionDetail, WorkoutSession } from '@/api/sessions'
import { testExercise } from './exercise-helpers'

/**
 * A finished workout of the list, with its totals: Day A of Push Pull Legs,
 * on Monday 9 November 2026 at 18:00 UTC, 45 minutes, 7 sets, 56 reps.
 */
export function testWorkoutSession(changes: Partial<WorkoutSession> = {}): WorkoutSession {
  return {
    id: 'session-1',
    plan_id: 'plan-ppl',
    plan_day_id: 'day-a',
    plan_name: 'Push Pull Legs',
    day_name: 'Day A – Push',
    started_at: '2026-11-09T18:00:00Z',
    finished_at: '2026-11-09T18:45:00Z',
    duration_seconds: 2700,
    feeling: null,
    notes: null,
    exercises_done: 2,
    sets_done: 7,
    reps_done: 56,
    volume_kg: '4480.000',
    ...changes,
  }
}

/**
 * A whole workout, with its exercises: the bench press (a warm-up of
 * 40 × 10, then 80 × 8 twice) and pull-ups skipped.
 */
export function testSessionDetail(changes: Partial<SessionDetail> = {}): SessionDetail {
  const set = (id: string, type: 'warm_up' | 'normal', weight: string | null, reps: number) => ({ id, set_type: type, weight_kg: weight, reps, duration_seconds: null, distance_meters: null, completed_at: '2026-11-09T18:05:00Z' })
  return {
    ...testWorkoutSession(),
    exercises: [
      { id: 'se-1', exercise_id: 12, plan_item_id: 'item-bench', superset_group: null, notes: null, exercise: testExercise({ id: 12, photos: [] }), sets: [set('ls-1', 'warm_up', '40.000', 10), set('ls-2', 'normal', '80.000', 8), set('ls-3', 'normal', '80.000', 8)] },
      { id: 'se-2', exercise_id: 31, plan_item_id: 'item-pullup', superset_group: null, notes: null, exercise: testExercise({ id: 31, name: 'Pullups', logging_type: 'reps', photos: [] }), sets: [] },
    ],
    ...changes,
  }
}

/** A set done: 80 kg × 8 on Monday 9 November 2026, a few minutes into the workout. */
export function testLoggedSet(changes: Partial<LoggedSet> = {}): LoggedSet {
  return {
    id: 'set-1',
    set_type: 'normal',
    weight_kg: '80.000',
    reps: 8,
    duration_seconds: null,
    distance_meters: null,
    completed_at: '2026-11-09T18:05:00Z',
    ...changes,
  }
}

/**
 * One workout of an exercise, as Progress reads them: that day of November
 * 2026 at 18:00 on the device's clock, so its date is the same in any time
 * zone, with these sets in order. A field not given was not logged.
 */
export function testExerciseWorkout(day: number, sets: Partial<LoggedSet>[], session: Partial<ExerciseWorkout['session']> = {}): ExerciseWorkout {
  const id = `w-${day}`
  return {
    session: { id, started_at: new Date(2026, 10, day, 18).toISOString(), plan_name: null, day_name: null, ...session },
    sets: sets.map((values, index) => testLoggedSet({ id: `${id}-${index}`, weight_kg: null, reps: null, ...values })),
  }
}
