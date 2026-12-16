/*
 * What a set of each logging type records: the fields it must fill and those
 * it may, and the types counted in reps. The server checks a workout with the
 * same rules (LoggingType::requiredFields(), optionalFields(), countsReps()):
 * a change here is a change there. How each type is scored or written out
 * (compare.ts, record-text.ts, set-fields.ts) builds on these.
 */
import type { LoggingType } from '@/api/exercises'

/** A set's measures, as the app's forms name them. */
export type SetMeasure = 'weight' | 'reps' | 'seconds' | 'meters'

export interface FieldRules {
  required: SetMeasure[]
  /** Filled or left empty; any measure in neither list stays empty. */
  optional: SetMeasure[]
}

/**
 * Whether a type is counted in reps: weight × reps and reps, the only ones a
 * set may be done for time, its reps the fixed amount and its seconds the
 * result. A timed or distance exercise already has one number.
 */
export function countsReps(type: LoggingType): boolean {
  return type === 'weight_reps' || type === 'reps'
}

/**
 * The measures a set must have and those it may. The weight may be left
 * empty on every type: a set done with the body alone, a pull-up with no
 * added weight, a hold or a carry with nothing held.
 * @param forTime done as fast as possible: the seconds are needed too
 */
export function fieldRules(type: LoggingType, forTime = false): FieldRules {
  if (countsReps(type)) return { required: forTime ? ['reps', 'seconds'] : ['reps'], optional: ['weight'] }
  return { required: [type === 'time' ? 'seconds' : 'meters'], optional: ['weight'] }
}

/**
 * Whether a set has a time: logged by time, or reps done for time. Last time
 * and the records keep these apart from the plain sets of the same exercise.
 */
export function isTimed(type: LoggingType, forTime: boolean): boolean {
  return type === 'time' || (forTime && countsReps(type))
}
