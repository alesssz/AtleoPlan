/*
 * Better, the same or worse than last time, exercise by exercise. The summary
 * and a workout's page in history put it beside each exercise, and count the
 * verdicts: "3 better · 1 same · 1 worse".
 *
 * Why not a workout's total volume (weight × reps of everything): it adds up
 * unlike exercises (a kilogram of squat is not a kilogram of curl), and
 * counts nothing done with the body alone, so ten sets of pull-ups weigh 0.
 * Each exercise is compared with itself instead, by the rule that fits how
 * it is logged:
 *
 * | Logged as     | The best set is the one with           | Example          |
 * |---------------|----------------------------------------|------------------|
 * | weight × reps | the highest estimated one-rep max      | 82.5×8 beats 85×5 |
 * | reps          | the most added weight, then most reps  | +5×6 beats 12    |
 * | time          | the most weight held, then the longest | 1:30 beats 1:15; 20 kg · 30 s beats 45 s |
 * | distance      | the most weight carried, then the longest | 500 m beats 400 m; 32 kg · 30 m beats 24 kg · 40 m |
 * | reps, for time | the most reps, then the fastest       | 50 in 1:05 beats 50 in 1:12 |
 *
 * "For time" is an exercise counted in reps done as fast as possible (a
 * plan item with `for_time`): its sets have seconds too. It is compared only
 * with last time done the same way (hasTimedSets): 50 in 1:12 says nothing
 * against 3 × 15, so GET /api/sessions/last-sets gives one last time of
 * each kind.
 *
 * The estimated one-rep max is Epley's, weight × (1 + reps / 30), the same as
 * for records. When the best sets tie, the total reps of the working sets
 * decide: 3×8 beats 2×8 at the same weight. Warm-ups never count.
 */
import type { LoggingType } from '@/api/exercises'
import type { SetType } from '@/api/plans'
import { countsReps } from '@/lib/logging-rules'

/** One set's values, whichever way they arrived: from the phone (numbers) or the API (weights as text). */
export interface SetValues {
  set_type: SetType
  /** Kilograms, as a number or as the API's exact text ("80.000"); null for none. */
  weight_kg: number | string | null
  reps: number | null
  duration_seconds: number | null
  distance_meters: number | null
}

export type Verdict = 'better' | 'same' | 'worse' | 'first'

export interface Comparison {
  verdict: Verdict
  best: SetValues
  /** Its best set last time; null the first time. */
  previousBest: SetValues | null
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
 * A set's score by the rule of its logging type, as a list compared item
 * by item: [estimated one-rep max] or [weight, reps], [weight, seconds],
 * [weight, meters]: the weight first, as for a pull-up's added weight.
 * A set of reps with seconds, done as fast as possible: [weight, reps, the
 * seconds negated], so that fewer seconds score higher.
 */
function score(set: SetValues, loggingType: LoggingType): number[] {
  const weight = Number(set.weight_kg ?? 0)
  const reps = set.reps ?? 0
  // Reps done as fast as possible: the same reps in less time is better
  if (countsReps(loggingType) && set.duration_seconds !== null) return [weight, reps, -set.duration_seconds]
  switch (loggingType) {
    case 'weight_reps': return [weight * (1 + reps / 30)]
    case 'reps': return [weight, reps]
    case 'time': return [weight, set.duration_seconds ?? 0]
    case 'distance': return [weight, set.distance_meters ?? 0]
  }
}

/**
 * Compares two scores item by item: 1 when `a` is higher, -1 when lower, 0
 * when equal. Differences below 0.001 are equal: 80 × (1 + 8/30) computed
 * twice may differ in its last decimal.
 */
function compareScores(a: number[], b: number[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const difference = (a[i] ?? 0) - (b[i] ?? 0)
    if (Math.abs(difference) > 0.001) return Math.sign(difference)
  }
  return 0
}

function working(sets: readonly SetValues[]): SetValues[] {
  return sets.filter(set => set.set_type !== 'warm_up')
}

/**
 * An exercise's best set by the rule of its logging type; null when it has
 * no set that counts.
 */
export function bestSet(sets: readonly SetValues[], loggingType: LoggingType): SetValues | null {
  return working(sets).reduce<SetValues | null>((best, set) => (best === null || compareScores(score(set, loggingType), score(best, loggingType)) > 0 ? set : best), null)
}

/**
 * An exercise of this workout against last time.
 * @param previous last time's sets; empty when it was never done
 * @returns the comparison; null when nothing that counts was done this time (skipped, or warm-ups only)
 */
export function compareExercise(sets: readonly SetValues[], previous: readonly SetValues[], loggingType: LoggingType): Comparison | null {
  const best = bestSet(sets, loggingType)
  if (best === null) return null
  const previousBest = bestSet(previous, loggingType)
  if (previousBest === null) return { verdict: 'first', best, previousBest: null }
  // The best sets first; when they tie, the total reps of the sets that count
  const totalReps = (list: readonly SetValues[]) => working(list).reduce((sum, set) => sum + (set.reps ?? 0), 0)
  const difference = compareScores(score(best, loggingType), score(previousBest, loggingType)) || Math.sign(totalReps(sets) - totalReps(previous))
  return { verdict: difference > 0 ? 'better' : difference < 0 ? 'worse' : 'same', best, previousBest }
}

export type VerdictCount = Record<Verdict, number>

/**
 * Counts the verdicts of a workout's exercises: "3 better · 1 same · 1 worse".
 * @param comparisons one per exercise; null for one with nothing that counts
 */
export function countVerdicts(comparisons: readonly (Comparison | null)[]): VerdictCount {
  const count: VerdictCount = { better: 0, same: 0, worse: 0, first: 0 }
  for (const comparison of comparisons) if (comparison) count[comparison.verdict]++
  return count
}

/**
 * The volume of one exercise, weight × reps of its sets that count, in
 * kilograms. Meaningful only for an exercise logged as weight × reps, and
 * never added across exercises.
 */
export function exerciseVolume(sets: readonly SetValues[]): number {
  return working(sets).reduce((sum, set) => sum + Number(set.weight_kg ?? 0) * (set.reps ?? 0), 0)
}

interface ComparedExercise {
  exercise_id: number
  exercise: { logging_type: LoggingType }
  sets: readonly SetValues[]
}

/**
 * Every exercise of a workout against last time, in order.
 * @param lastSets last time's sets, by exercise and kind (two entries for an exercise done both for reps and for time); an exercise missing was never done
 * @returns one comparison per exercise; null for one with nothing that counts
 */
export function compareWorkout(exercises: readonly ComparedExercise[], lastSets: readonly { exercise_id: number, sets: readonly SetValues[] }[]): (Comparison | null)[] {
  return exercises.map((item) => {
    // Last time of the same exercise, done the same way: timed or not
    const timed = hasTimedSets(item.sets)
    const previous = lastSets.find(entry => entry.exercise_id === item.exercise_id && hasTimedSets(entry.sets) === timed)?.sets ?? []
    return compareExercise(item.sets, previous, item.exercise.logging_type)
  })
}
