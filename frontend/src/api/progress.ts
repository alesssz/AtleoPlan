/*
 * Progress's numbers that need the server: the working sets per muscle group
 * (GET /api/progress/muscle-sets), the exercises done (GET
 * /api/progress/exercises) and an exercise's sets (GET
 * /api/exercises/{id}/sets). The weeks come from the calendar's answer.
 */
import { useQuery } from '@tanstack/react-query'
import type { Exercise } from '@/api/exercises'
import type { Muscle } from '@/api/muscles'
import { sessionKeys, type LoggedSet } from '@/api/sessions'
import type { Span } from '@/lib/calendar'
import { request } from '@/lib/http'

export interface MuscleSets {
  muscle: Muscle
  /** Working sets, warm-ups left out. */
  sets: number
}

/** One workout of an exercise's progress: its sets, warm-ups included, in order. */
export interface ExerciseWorkout {
  session: { id: string, started_at: string, plan_name: string | null, day_name: string | null }
  sets: LoggedSet[]
}

/** One exercise of Progress's Exercises tab. */
export interface DoneExercise {
  exercise: Exercise
  last_done_at: string
  /** Finished workouts with at least one of its sets. */
  workouts: number
  /** Its latest workouts, the latest first, up to four: how the last went (lastVerdict()). */
  recent: ExerciseWorkout[]
}

/** The kinds of personal record (D2.8); an exercise has those of its logging type. */
export type RecordKind = 'e1rm' | 'heaviest' | 'most_reps' | 'longest' | 'fastest'

/** One record: the set that set it, and its workout. */
export interface PersonalRecord {
  kind: RecordKind
  set: Pick<LoggedSet, 'weight_kg' | 'reps' | 'duration_seconds' | 'distance_meters'>
  session: { id: string, started_at: string }
}

export interface ExerciseRecords {
  exercise: Exercise
  /** The main measure first, the weight after. */
  records: PersonalRecord[]
}

export interface Records {
  /** The exercise with the latest record first. */
  exercises: ExerciseRecords[]
  /** Broken lately, the latest first, up to ten. */
  recent: (PersonalRecord & { exercise: Exercise })[]
}

// Under the workouts' key, so a workout saved or deleted refreshes them too.
// The language is in those with names, which come translated
export const progressKeys = {
  muscleSets: (span: Span, language: string) => [...sessionKeys.all, 'muscle-sets', span.from.toISOString(), span.to.toISOString(), language] as const,
  exercises: (language: string) => [...sessionKeys.all, 'progress-exercises', language] as const,
  exerciseSets: (id: number, from: Date | null) => [...sessionKeys.all, 'exercise-sets', id, from?.toISOString() ?? null] as const,
  records: (language: string) => [...sessionKeys.all, 'records', language] as const,
}

/** Most sets first. */
export function useMuscleSets(span: Span, language: string) {
  return useQuery({
    queryKey: progressKeys.muscleSets(span, language),
    queryFn: ({ signal }) => request<{ data: MuscleSets[] }>(
      `/api/progress/muscle-sets?from=${encodeURIComponent(span.from.toISOString())}&to=${encodeURIComponent(span.to.toISOString())}`,
      { signal },
    ).then(answer => answer.data),
  })
}

/** The latest done first. */
export function useDoneExercises(language: string) {
  return useQuery({
    queryKey: progressKeys.exercises(language),
    queryFn: ({ signal }) => request<{ data: DoneExercise[] }>('/api/progress/exercises', { signal }).then(answer => answer.data),
  })
}

/**
 * @param from the period's first moment; null for every workout
 * @returns the latest workout first
 */
export function useExerciseSets(id: number, from: Date | null) {
  return useQuery({
    queryKey: progressKeys.exerciseSets(id, from),
    queryFn: ({ signal }) => request<{ data: ExerciseWorkout[] }>(
      `/api/exercises/${id}/sets${from ? `?from=${encodeURIComponent(from.toISOString())}` : ''}`,
      { signal },
    ).then(answer => answer.data),
  })
}

export function useRecords(language: string) {
  return useQuery({
    queryKey: progressKeys.records(language),
    queryFn: ({ signal }) => request<{ data: Records }>('/api/progress/records', { signal }).then(answer => answer.data),
  })
}
