/*
 * The rules every screen applies to sets, whatever kind of page shows them:
 * the estimated one-rep max, which sets count, when two scores are the same,
 * which last time an exercise is held against, and how a set is numbered.
 * Comparisons (compare.ts), live records (live-records.ts) and Progress build
 * on them, so they agree on a set; the server's FindRecords uses the same
 * formula and the same rule on warm-ups.
 */
import type { TFunction } from 'i18next'
import type { SetType } from '@/api/plans'

/**
 * A set's measures, whichever way they arrived: from the phone (numbers) or
 * the API (weights as exact text, "80.000"). Weights in kilograms; null for
 * a measure the set lacks.
 */
export interface SetValues {
  weight_kg: number | string | null
  reps: number | null
  duration_seconds: number | null
  distance_meters: number | null
}

/** A set's measures and its type, which decides whether it counts. */
export type TypedSetValues = SetValues & { set_type: SetType }

/**
 * The estimated one-rep max, Epley's formula: weight × (1 + reps / 30).
 * 80 kg × 8 → 101.3 kg.
 */
export function estimatedOneRepMax(weightKg: number, reps: number): number {
  return weightKg * (1 + reps / 30)
}

/**
 * Below this, two scores are the same: 80 × (1 + 8/30) worked out twice may
 * differ in its last decimal.
 */
export const SCORE_TOLERANCE = 0.001

/**
 * The sets that count: every set but the warm-ups, which count neither for
 * volume, nor for records, nor in a plan's summary. A set with no type, a
 * record's, counts.
 */
export function workingSets<T extends { set_type?: SetType }>(sets: readonly T[]): T[] {
  return sets.filter(set => set.set_type !== 'warm_up')
}

/**
 * Whether a list of sets was timed: one of them has seconds. True for an
 * exercise logged by time, and for one counted in reps done as fast as
 * possible ("50 in 1:12"); the kind that last time must match.
 */
export function hasTimedSets(sets: readonly Pick<SetValues, 'duration_seconds'>[]): boolean {
  return sets.some(set => set.duration_seconds !== null)
}

/**
 * Last time an exercise was done the same way, timed or not, from GET
 * /api/sessions/last-sets, which gives the last time of each kind: 50 in
 * 1:12 says nothing against 3 × 15.
 * @param timed whether it is done timed now (hasTimedSets)
 * @returns the entry; undefined when never done that way
 */
export function lastTimeOfKind<T extends { exercise_id: number, sets: readonly Pick<SetValues, 'duration_seconds'>[] }>(lastSets: readonly T[], exerciseId: number, timed: boolean): T | undefined {
  return lastSets.find(entry => entry.exercise_id === exerciseId && hasTimedSets(entry.sets) === timed)
}

/** How a set is named on screen. */
export interface SetNumber {
  /** True for a warm-up, counted apart from the others. */
  warmUp: boolean
  /** Its number among the warm-ups, or among the other sets, from 1. */
  number: number
}

/**
 * The numbers of an exercise's sets: warm-ups are counted apart, so the sets
 * that count are 1, 2, 3 whatever warm-ups come first ("W W 1 2 3", not "W W 3
 * 4 5"). Drop and failure sets are numbered with the normal ones: they count
 * for volume.
 */
export function setNumbers(sets: readonly { set_type: SetType }[]): SetNumber[] {
  let warmUps = 0
  let others = 0
  return sets.map(set => set.set_type === 'warm_up'
    ? { warmUp: true, number: ++warmUps }
    : { warmUp: false, number: ++others })
}

/**
 * One set's number. An index past the end, which a screen's lookup by
 * index cannot rule out, reads as a set that counts.
 * @param index the set's index, from 0
 */
export function setNumber(sets: readonly { set_type: SetType }[], index: number): SetNumber {
  return setNumbers(sets)[index] ?? { warmUp: false, number: index + 1 }
}

/** A set's name on screen: "Warm-up 1", "Set 2". */
export function setName(number: SetNumber, t: TFunction): string {
  return number.warmUp ? t('workout.warmUpName', { number: number.number }) : t('workout.setName', { number: number.number })
}
