/*
 * An exercise's progress, worked out on the phone from its sets as the API
 * sends them (GET /api/exercises/{id}/sets), by the rules compare.ts holds for
 * last time, so they live in one place (D2.8). Each workout gets the measure
 * its chart draws:
 *
 * | Logged as      | Measure                                   | Better  |
 * |----------------|-------------------------------------------|---------|
 * | weight × reps  | the best set's estimated one-rep max (kg) | higher  |
 * | reps           | the most reps in a set                    | higher  |
 * | time           | the longest, in seconds                   | higher  |
 * | distance       | the longest, in metres                    | higher  |
 * | reps, for time | the best set's seconds                    | lower   |
 *
 * A weight held, carried or added shows in the best set's text, beside the
 * chart, not in the measure: one line cannot draw both. An exercise counted in
 * reps done both ways has two kinds, each its own chart and comparison, as
 * last time keeps them apart.
 */
import type { LoggingType } from '@/api/exercises'
import type { DoneExercise, ExerciseWorkout } from '@/api/progress'
import { bestSet, compareExercise, exerciseVolume, hasTimedSets, type Comparison, type SetValues, type Verdict } from '@/components/history/compare'
import { countsReps } from '@/lib/logging-rules'

/** Reps done as fast as possible, or not: only for an exercise counted in reps. */
export type ProgressKind = 'plain' | 'timed'

export type Period = '1m' | '3m' | '1y' | 'all'

export const PERIODS: readonly Period[] = ['1m', '3m', '1y', 'all']

export interface WorkoutProgress {
  workout: ExerciseWorkout
  /** The chart's value: see the table above. */
  measure: number
  comparison: Comparison
  /** Kilograms of weight × reps; null for an exercise logged another way, or for time. */
  volumeKg: number | null
}

/** Whether the measure is better lower: the seconds of reps for time. */
export function lowerIsBetter(kind: ProgressKind): boolean {
  return kind === 'timed'
}

/**
 * The kinds an exercise was done in, plain first. Only one counted in reps
 * can be timed: an exercise logged by time always has seconds.
 */
export function kindsOf(workouts: readonly ExerciseWorkout[], loggingType: LoggingType): ProgressKind[] {
  if (!countsReps(loggingType)) return ['plain']
  const kinds = new Set(workouts.map(workout => kindOfSets(workout.sets)))
  return (['plain', 'timed'] as const).filter(kind => kinds.has(kind))
}

function kindOfSets(sets: readonly SetValues[]): ProgressKind {
  return hasTimedSets(sets) ? 'timed' : 'plain'
}

function working(sets: readonly SetValues[]): SetValues[] {
  return sets.filter(set => set.set_type !== 'warm_up')
}

function measureOf(sets: readonly SetValues[], best: SetValues, loggingType: LoggingType, kind: ProgressKind): number {
  if (kind === 'timed') return best.duration_seconds ?? 0
  switch (loggingType) {
    case 'weight_reps': return Number(best.weight_kg ?? 0) * (1 + (best.reps ?? 0) / 30)
    // The most reps rather than the best set's: with an added weight the
    // best set may have fewer, and the line would fall as the weight rises
    case 'reps': return Math.max(...working(sets).map(set => set.reps ?? 0))
    case 'time': return best.duration_seconds ?? 0
    case 'distance': return best.distance_meters ?? 0
  }
}

/**
 * Each workout of one kind with its measure, its best set against the
 * workout before it, and its volume.
 * @param workouts the latest first, as the API sends them
 * @returns the latest first; workouts with only warm-ups are left out
 */
export function progressOf(workouts: readonly ExerciseWorkout[], loggingType: LoggingType, kind: ProgressKind): WorkoutProgress[] {
  const ofKind = workouts.filter(workout => kindsOf([workout], loggingType)[0] === kind && bestSet(workout.sets, loggingType) !== null)
  return ofKind.map((workout, index) => {
    const previous = ofKind[index + 1]?.sets ?? []
    const comparison = compareExercise(workout.sets, previous, loggingType)!
    return {
      workout,
      measure: measureOf(workout.sets, comparison.best, loggingType, kind),
      comparison,
      volumeKg: loggingType === 'weight_reps' && kind === 'plain' ? exerciseVolume(workout.sets) : null,
    }
  })
}

/** The best set of all, by the same rule as each workout's; null for none. */
export function bestOf(progress: readonly WorkoutProgress[], loggingType: LoggingType): WorkoutProgress | null {
  const best = bestSet(progress.map(entry => entry.comparison.best), loggingType)
  return progress.find(entry => entry.comparison.best === best) ?? null
}

export interface RepsAtWeight {
  weightKg: number
  reps: number
  /** When it was first done: the latest first in the list, so the oldest of a tie. */
  startedAt: string
}

/**
 * The most reps done at each weight, the heaviest first: weight × reps only,
 * working sets with a weight. Shown as a table, never as a record broken.
 */
export function repsAtEachWeight(progress: readonly WorkoutProgress[]): RepsAtWeight[] {
  const byWeight = new Map<number, RepsAtWeight>()
  // Oldest first, so a tie keeps the first time it was done
  for (const { workout } of [...progress].reverse()) {
    for (const set of working(workout.sets)) {
      if (set.weight_kg === null || set.reps === null) continue
      const weightKg = Number(set.weight_kg)
      const current = byWeight.get(weightKg)
      if (!current || set.reps > current.reps) byWeight.set(weightKg, { weightKg, reps: set.reps, startedAt: workout.session.started_at })
    }
  }
  return [...byWeight.values()].sort((a, b) => b.weightKg - a.weightKg)
}

/**
 * The period's first moment, the device's midnight; null for every workout.
 * Calendar months, so a month back from 31 March is 28 or 29 February's end.
 */
export function periodStart(period: Period, today: Date): Date | null {
  const months = { '1m': 1, '3m': 3, '1y': 12, 'all': null }[period]
  if (months === null) return null
  const start = new Date(today.getFullYear(), today.getMonth() - months, 1)
  const lastDay = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate()
  return new Date(start.getFullYear(), start.getMonth(), Math.min(today.getDate(), lastDay))
}

/**
 * How an exercise's last workout went against the one before of its kind;
 * null when its last workout had warm-ups only.
 */
export function lastVerdict(entry: DoneExercise): Verdict | null {
  const loggingType = entry.exercise.logging_type
  const last = entry.recent[0]
  if (!last) return null
  const kind = kindsOf([last], loggingType)[0] ?? 'plain'
  const latest = progressOf(entry.recent, loggingType, kind)[0]
  return latest?.workout === last ? latest.comparison.verdict : null
}

export type DoneOrder = 'frequent' | 'recent' | 'name'

export const DONE_ORDERS: readonly DoneOrder[] = ['frequent', 'recent', 'name']

/**
 * The exercises done in an order: the most workouts first, the latest done
 * first, or by name in the user's language. Ties go to the latest done.
 */
export function sortDone(entries: readonly DoneExercise[], order: DoneOrder, language: string): DoneExercise[] {
  const latest = (a: DoneExercise, b: DoneExercise) => b.last_done_at.localeCompare(a.last_done_at)
  const collator = new Intl.Collator(language)
  return [...entries].sort((a, b) => {
    if (order === 'frequent') return b.workouts - a.workouts || latest(a, b)
    if (order === 'name') return collator.compare(a.exercise.name, b.exercise.name)
    return latest(a, b)
  })
}
