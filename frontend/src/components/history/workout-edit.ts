/*
 * Editing a past workout (FEAT-6's page): the server's workout turned into
 * fields as typed, in the user's unit, and back into the body of the PUT
 * that saves it whole. No React, so tested as functions.
 *
 * A value left as it was goes back as it came: the field shows at most two
 * decimals in the user's unit, and 61.235 kg read in pounds and written back
 * would otherwise drift by a gram.
 */
import type { Exercise, LoggingType } from '@/api/exercises'
import type { SetType } from '@/api/plans'
import type { LoggedSet, SessionDetail, SessionInput } from '@/api/sessions'
import { hasTimedSets } from '@/components/history/compare'
import { inputTotals } from '@/components/history/totals'
import { newId, parseDecimal, parseWhole, toKilograms } from '@/components/plans/plan-draft'
import { weightIn } from '@/components/plans/plan-format'
import { loadPending } from '@/components/workout/session-storage'
import type { SetField } from '@/components/workout/workout-session'
import { formatNumber, type WeightUnit } from '@/lib/format'

/** A set as the page edits it: its values as typed. */
export interface EditSet {
  id: string
  set_type: SetType
  weight: string
  reps: string
  seconds: string
  meters: string
  completed_at: string
  /** The set as the server had it, null for one added here. */
  original: LoggedSet | null
  /** Its fields as first shown, to tell a value left alone. */
  shown: Record<SetField, string> | null
}

export interface EditExercise {
  id: string
  exercise: Exercise
  plan_item_id: string | null
  superset_group: number | null
  notes: string | null
  /** Reps done as fast as possible: its sets have a time too. */
  forTime: boolean
  sets: EditSet[]
}

export interface WorkoutEdit {
  feeling: number | null
  notes: string
  exercises: EditExercise[]
}

/** At most this many sets per exercise, as the server takes. */
export const MAX_SETS = 50

/** A number for a field, in the user's language, without thousands separators. */
function text(value: number | null, language: string): string {
  return value === null ? '' : formatNumber(value, language, { useGrouping: false, maximumFractionDigits: 2 })
}

function fieldsOf(set: LoggedSet, unit: WeightUnit, language: string): Record<SetField, string> {
  return {
    weight: set.weight_kg === null ? '' : text(weightIn(Number(set.weight_kg), unit), language),
    reps: text(set.reps, language),
    seconds: text(set.duration_seconds, language),
    meters: text(set.distance_meters, language),
  }
}

/** The workout from the server, as fields to edit. */
export function editFrom(session: SessionDetail, unit: WeightUnit, language: string): WorkoutEdit {
  return {
    feeling: session.feeling ?? null,
    notes: session.notes ?? '',
    exercises: session.exercises.map(item => ({
      id: item.id,
      exercise: item.exercise,
      plan_item_id: item.plan_item_id,
      superset_group: item.superset_group,
      notes: item.notes,
      forTime: hasTimedSets(item.sets) && countsReps(item.exercise.logging_type),
      sets: item.sets.map((set) => {
        const shown = fieldsOf(set, unit, language)
        return { id: set.id, set_type: set.set_type, ...shown, completed_at: set.completed_at, original: set, shown }
      }),
    })),
  }
}

function countsReps(type: LoggingType): boolean {
  return type === 'weight_reps' || type === 'reps'
}

/**
 * A set added to an exercise: the values of its last set, which a forgotten
 * set most often repeats, or empty fields for an exercise skipped. Done when
 * the workout ended, as nothing says when it really was.
 */
export function addedSet(item: EditExercise, session: Pick<SessionDetail, 'started_at' | 'finished_at'>): EditSet {
  const last = item.sets.at(-1)
  return {
    id: newId(),
    set_type: last?.set_type === 'warm_up' ? 'normal' : last?.set_type ?? 'normal',
    weight: last?.weight ?? '',
    reps: last?.reps ?? '',
    seconds: last?.seconds ?? '',
    meters: last?.meters ?? '',
    completed_at: session.finished_at ?? last?.completed_at ?? session.started_at,
    original: null,
    shown: null,
  }
}

/** The fields an exercise's sets must have, and those they may. */
function rules(item: EditExercise): { required: SetField[], optional: SetField[] } {
  switch (item.exercise.logging_type) {
    case 'weight_reps':
    case 'reps':
      return item.forTime ? { required: ['reps', 'seconds'], optional: ['weight'] } : { required: ['reps'], optional: ['weight'] }
    case 'time': return { required: ['seconds'], optional: ['weight'] }
    case 'distance': return { required: ['meters'], optional: ['weight'] }
  }
}

/** The largest value the server takes in each field, in the field's own unit. */
const LIMITS: Record<SetField, number> = { weight: 9999.999, reps: 9999, seconds: 86_400, meters: 1_000_000 }

/**
 * The fields that cannot be saved, as `setId.field`: a required one empty, or
 * any not a number in the server's range (a weight, in kilograms, at most
 * 9,999.999; the others whole).
 */
export function editProblems(edit: WorkoutEdit, unit: WeightUnit): Set<string> {
  const problems = new Set<string>()
  for (const item of edit.exercises) {
    const { required, optional } = rules(item)
    for (const set of item.sets) {
      for (const field of [...required, ...optional]) {
        const value = set[field].trim()
        if (value === '') {
          if (required.includes(field)) problems.add(`${set.id}.${field}`)
          continue
        }
        const number = field === 'weight' ? parseDecimal(value) : parseWhole(value)
        const inUnit = number === null || Number.isNaN(number) ? null : field === 'weight' ? toKilograms(number, unit) : number
        if (inUnit === null || inUnit < 0 || inUnit > LIMITS[field]) problems.add(`${set.id}.${field}`)
      }
    }
  }
  return problems
}

/** The PUT body: the workout as it was, with the edited sets, feeling and notes. */
export function editToInput(session: SessionDetail, edit: WorkoutEdit, unit: WeightUnit): SessionInput {
  return {
    plan_id: session.plan_id,
    plan_day_id: session.plan_day_id ?? null,
    plan_name: session.plan_name ?? null,
    day_name: session.day_name,
    started_at: session.started_at,
    finished_at: session.finished_at,
    duration_seconds: session.duration_seconds ?? null,
    feeling: edit.feeling,
    notes: edit.notes.trim() || null,
    exercises: edit.exercises.map((item) => {
      const { required, optional } = rules(item)
      const kept = new Set([...required, ...optional])
      return {
        id: item.id,
        exercise_id: item.exercise.id,
        plan_item_id: item.plan_item_id,
        superset_group: item.superset_group,
        notes: item.notes,
        sets: item.sets.map((set) => {
          // A field left as it was keeps the server's exact value
          const same = (field: SetField) => set.original !== null && set.shown !== null && set[field] === set.shown[field]
          const whole = (field: SetField) => (kept.has(field) ? parseWhole(set[field]) : null)
          const weight = parseDecimal(set.weight)
          return {
            id: set.id,
            set_type: set.set_type,
            weight_kg: !kept.has('weight') ? null : same('weight') ? numberOrNull(set.original?.weight_kg) : weight === null ? null : toKilograms(weight, unit),
            reps: same('reps') ? set.original?.reps ?? null : whole('reps'),
            duration_seconds: same('seconds') ? set.original?.duration_seconds ?? null : whole('seconds'),
            distance_meters: same('meters') ? set.original?.distance_meters ?? null : whole('meters'),
            completed_at: set.completed_at,
          }
        }),
      }
    }),
  }
}

function numberOrNull(value: string | null | undefined): number | null {
  return value === null || value === undefined ? null : Number(value)
}

/**
 * The workout as the page will show it once saved, for the cache, while the
 * PUT may still wait for the network: the server's shape, weights as exact
 * text, totals worked out as the server would.
 */
export function editedDetail(session: SessionDetail, input: SessionInput): SessionDetail {
  const totals = inputTotals(input)
  return {
    ...session,
    exercises_done: totals.exercises,
    sets_done: totals.sets,
    reps_done: totals.reps,
    feeling: input.feeling,
    notes: input.notes,
    exercises: session.exercises.map((item, index) => ({
      ...item,
      sets: (input.exercises[index]?.sets ?? []).map(set => ({
        ...set,
        weight_kg: set.weight_kg === null ? null : set.weight_kg.toFixed(3),
      })),
    })),
  }
}

/**
 * The workout as this phone will send it, while a change waits in the queue:
 * the server still answers the old one, and the page, or a second edit,
 * must not bring it back.
 */
export function withPending(session: SessionDetail): SessionDetail {
  const pending = loadPending()[session.id]
  return pending ? editedDetail(session, pending) : session
}
