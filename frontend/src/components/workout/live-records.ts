/*
 * Workout mode's "New record" (D1.4.9), worked out on the phone as sets are
 * ticked, offline too, against the records read at Start with last time
 * (WorkoutExercise.bests). The rules are the server's FindRecords', kind by
 * kind (D2.8): a change to one is a change to the other.
 *
 * A set breaks a record when it beats the best of the workouts before this
 * one, and of the sets before it in this one: a second set at the same
 * weight breaks nothing again, a heavier one does. A kind with no record yet
 * breaks nothing: the first workout with an exercise only sets its records.
 */
import type { LoggingType } from '@/api/exercises'
import type { PersonalRecord, RecordKind } from '@/api/progress'
import type { SetType } from '@/api/plans'
import type { WeightUnit } from '@/lib/format'
import { countsReps } from '@/lib/logging-rules'
import { doneSets, type WorkoutExercise } from './workout-session'

/** A set's values, in kilograms, as the server stores them. */
export interface RecordSet {
  id?: string
  set_type?: SetType
  weight_kg: number | string | null
  reps: number | null
  duration_seconds: number | null
  distance_meters: number | null
}

/**
 * A set's value for each kind of its logging type; the kinds it has nothing
 * for are left out. Reps done for time have only `fastest`, the most reps and
 * then the fewest seconds as one number.
 */
export function recordValues(set: RecordSet, loggingType: LoggingType): Partial<Record<RecordKind, number>> {
  const weight = Number(set.weight_kg ?? 0)
  const reps = set.reps ?? 0
  const seconds = set.duration_seconds ?? 0
  const byReps = countsReps(loggingType)
  if (byReps && set.duration_seconds !== null) return reps > 0 ? { fastest: reps * 1_000_000 - seconds } : {}

  const values: Partial<Record<RecordKind, number>> = {}
  if (weight > 0) values.heaviest = weight
  if (loggingType === 'weight_reps' && weight > 0 && reps > 0) values.e1rm = weight * (1 + reps / 30)
  if (loggingType === 'reps' && reps > 0) values.most_reps = reps
  if (loggingType === 'time' && seconds > 0) values.longest = seconds
  if (loggingType === 'distance' && (set.distance_meters ?? 0) > 0) values.longest = set.distance_meters ?? 0
  return values
}

/** As the server orders a set's records: the main measure first, the weight after. */
const KIND_ORDER: readonly RecordKind[] = ['e1rm', 'most_reps', 'longest', 'fastest', 'heaviest']

/** 80 × (1 + 8/30) worked out twice may differ in its last decimal. */
const EPSILON = 0.001

export interface BrokenSet {
  /** The set's id, as in the workout. */
  id: string
  kinds: RecordKind[]
}

/**
 * The sets of one exercise that broke a record, in order, each with the
 * kinds it broke.
 * @param sets the ticked sets, in order, warm-ups included (they never count)
 * @param bests the records before this workout
 */
export function brokenSets(sets: readonly (RecordSet & { id: string })[], bests: readonly PersonalRecord[], loggingType: LoggingType): BrokenSet[] {
  // Only the kinds with a record: the first time sets them, breaking none
  const standing = new Map<RecordKind, number>()
  for (const best of bests) {
    const value = recordValues(best.set, loggingType)[best.kind]
    if (value !== undefined) standing.set(best.kind, value)
  }

  const broken: BrokenSet[] = []
  for (const set of sets) {
    if (set.set_type === 'warm_up') continue
    const kinds: RecordKind[] = []
    const values = recordValues(set, loggingType)
    for (const kind of KIND_ORDER) {
      const value = values[kind]
      const best = standing.get(kind)
      if (value === undefined || best === undefined || value <= best + EPSILON) continue
      kinds.push(kind)
      standing.set(kind, value)
    }
    if (kinds.length > 0) broken.push({ id: set.id, kinds })
  }
  return broken
}

/**
 * The records an exercise broke in this workout, each kind once with the
 * best set that broke it: the last to break it, as each beat the one before.
 * For the summary, as history lists them (FindRecords::brokenIn()).
 */
export function recordsBroken<S extends RecordSet & { id: string }>(sets: readonly S[], bests: readonly PersonalRecord[], loggingType: LoggingType): { kind: RecordKind, set: S }[] {
  const byKind = new Map<RecordKind, S>()
  for (const { id, kinds } of brokenSets(sets, bests, loggingType)) {
    const set = sets.find(candidate => candidate.id === id)!
    for (const kind of kinds) byKind.set(kind, set)
  }
  return [...byKind].map(([kind, set]) => ({ kind, set }))
}

/**
 * The kinds each ticked set of a workout's exercise broke, by set id, for
 * workout mode's rows.
 */
export function recordsBySet(item: WorkoutExercise, unit: WeightUnit): Map<string, RecordKind[]> {
  return new Map(brokenSets(doneSets(item, unit), item.bests ?? [], item.exercise.logging_type).map(({ id, kinds }) => [id, kinds]))
}
