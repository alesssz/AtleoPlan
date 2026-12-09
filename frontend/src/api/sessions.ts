/*
 * The workouts' API: sending a whole workout, last time's sets for workout
 * mode, history, and Home's calendar.
 *
 * Sending is a plain function rather than a mutation hook: the queue of
 * workouts waiting for the network (src/lib/pending-sessions.ts) calls it
 * again later, outside any page.
 */
import { queryOptions, useInfiniteQuery, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import type { Exercise } from '@/api/exercises'
import type { PersonalRecord } from '@/api/progress'
import { homeKeys } from '@/api/home'
import type { SetType } from '@/api/plans'
import type { DateFilter, Span } from '@/lib/calendar'
import { nextPageOf, request, requestData } from '@/lib/http'

/** As sent by LoggedSetResource. */
export interface LoggedSet {
  /** Made on the phone. */
  id: string
  /** What was really done. */
  set_type: SetType
  /** Kilograms, exact text: "80.000". */
  weight_kg: string | null
  reps: number | null
  duration_seconds: number | null
  distance_meters: number | null
  /** UTC. */
  completed_at: string
}

/** Weights in kilograms, as numbers. */
export interface LoggedSetInput {
  id: string
  set_type: SetType
  weight_kg: number | null
  reps: number | null
  duration_seconds: number | null
  distance_meters: number | null
  /** ISO 8601 with the device's offset, which keeps the exact moment. */
  completed_at: string
}

export interface SessionExerciseInput {
  id: string
  exercise_id: number
  /** null for an exercise added during the workout. */
  plan_item_id: string | null
  superset_group: number | null
  notes: string | null
  /** Empty for a skipped exercise. */
  sets: LoggedSetInput[]
}

/** PUT /api/sessions/{id}. */
export interface SessionInput {
  /** null for a free workout. */
  plan_id: string | null
  plan_day_id: string | null
  /** Copies of the names at the start. */
  plan_name: string | null
  day_name: string | null
  /** ISO 8601 with the device's offset. */
  started_at: string
  /** null while in progress. */
  finished_at: string | null
  /** The time actually trained, pauses left out. */
  duration_seconds: number | null
  /** The summary's 1–5. */
  feeling: number | null
  notes: string | null
  exercises: SessionExerciseInput[]
}

/** As sent by WorkoutSessionResource; the totals only when the query adds them. */
export interface WorkoutSession {
  id: string
  /** The plan followed, if it still exists. */
  plan_id: string | null
  plan_day_id?: string | null
  /** The names at the time. */
  plan_name?: string | null
  day_name: string | null
  started_at: string
  finished_at: string | null
  /** Pauses left out. */
  duration_seconds?: number | null
  feeling?: number | null
  notes?: string | null
  /** Exercises with at least one set. */
  exercises_done?: number
  /** Warm-ups excluded. */
  sets_done?: number
  /** Bodyweight sets included: the number the screens show. */
  reps_done?: number
  /**
   * Exact text in kilograms. Not shown: a workout's total adds up unlike
   * exercises (compare.ts).
   */
  volume_kg?: string
}

export interface SessionExercise {
  id: string
  exercise_id: number
  plan_item_id: string | null
  superset_group: number | null
  notes: string | null
  exercise: Exercise
  /** Empty for a skipped exercise. */
  sets: LoggedSet[]
}

export interface SessionDetail extends WorkoutSession {
  exercises: SessionExercise[]
}

/** A record a workout broke, by exercise. */
export type BrokenRecord = PersonalRecord & { exercise_id: number }

export interface SessionWithLastSets {
  session: SessionDetail
  /**
   * For each exercise done before this workout, the previous time's sets;
   * the others left out (backend FindLastSets).
   */
  lastSets: LastSets[]
  /** The personal records it broke (backend FindRecords::brokenIn()). */
  records: BrokenRecord[]
}

export interface SessionPage {
  /** Newest first, with totals. */
  data: WorkoutSession[]
  meta: { current_page: number, last_page: number, total: number }
}

/** One workout of GET /api/sessions/calendar: only what the calendar and Progress's Overview show. */
export interface CalendarSession {
  id: string
  started_at: string
  duration_seconds: number | null
  /** Null when not from a plan, or its day was deleted. */
  plan_day_id: string | null
}

/** The backend's default. */
export const SESSIONS_PER_PAGE = 20

/** One entry of GET /api/sessions/last-sets. */
export interface LastSets {
  exercise_id: number
  session_id: string
  started_at: string
  sets: LoggedSet[]
  /**
   * From GET /api/sessions/last-sets only: the records a set of this kind
   * must beat. Missing from an answer cached before they came.
   */
  bests?: PersonalRecord[]
}

export const sessionKeys = {
  all: ['sessions'] as const,
  lastSets: (exerciseIds: number[]) => ['sessions', 'last-sets', exerciseIds] as const,
  /** History between two moments, either end open. */
  listOf: (filter: DateFilter) => ['sessions', 'list', { from: filter.from?.toISOString() ?? null, to: filter.to?.toISOString() ?? null }] as const,
  calendar: (span: Span) => ['sessions', 'calendar', span.from.toISOString(), span.to.toISOString()] as const,
  /** With the exercises' names in this language. */
  detail: (id: string, language: string) => ['sessions', 'detail', id, language] as const,
}

/**
 * @param exerciseIds at most 50
 * @returns one entry per exercise done before; the others are left out
 */
export function fetchLastSets(exerciseIds: number[], signal?: AbortSignal): Promise<LastSets[]> {
  return requestData<LastSets[]>(`/api/sessions/last-sets?exercises=${exerciseIds.join(',')}`, { signal })
}

/**
 * Last time's sets of a plan day's exercises, read ahead online and started
 * from offline: the ids sorted, so both find the same cached answer.
 */
export function lastSetsQuery(exerciseIds: number[]) {
  const ids = [...new Set(exerciseIds)].sort((a, b) => a - b)
  return queryOptions({
    queryKey: sessionKeys.lastSets(ids),
    queryFn: ({ signal }) => fetchLastSets(ids, signal),
  })
}

/**
 * Created the first time and replaced afterwards, so sending again is safe.
 * @throws ApiError: status 0 offline, 410 when it was deleted elsewhere
 */
export function sendSession(id: string, input: SessionInput, signal?: AbortSignal): Promise<WorkoutSession> {
  return requestData<WorkoutSession>(`/api/sessions/${id}`, { method: 'PUT', body: input, signal })
}

/** History: finished workouts, newest first. No language in the key: no exercise names. */
/**
 * `&from=…&to=…`, the ends given. They are the device's midnights, sent in
 * UTC: the server has no idea where the user's day begins.
 */
function spanQuery(span: DateFilter): string {
  const ends = (['from', 'to'] as const).flatMap(end => (span[end] ? [`${end}=${encodeURIComponent(span[end].toISOString())}`] : []))
  return ends.map(end => `&${end}`).join('')
}

/** @param filter only the workouts started in it; both ends null for every one */
export function useSessions(filter: DateFilter = { from: null, to: null }) {
  return useInfiniteQuery({
    queryKey: sessionKeys.listOf(filter),
    queryFn: ({ pageParam, signal }) =>
      request<SessionPage>(`/api/sessions?status=finished&page=${pageParam}&per_page=${SESSIONS_PER_PAGE}${spanQuery(filter)}`, { signal }),
    initialPageParam: 1,
    getNextPageParam: nextPageOf,
  })
}

/**
 * The finished workouts of a span, at most a year, oldest first.
 * @param enabled false when the span's workouts are already known (this week, from Home)
 */
export function useCalendar(span: Span, enabled = true) {
  return useQuery({
    queryKey: sessionKeys.calendar(span),
    queryFn: ({ signal }) => requestData<CalendarSession[]>(`/api/sessions/calendar?${spanQuery(span).slice(1)}`, { signal }),
    enabled,
  })
}

export function fetchSession(id: string, signal?: AbortSignal): Promise<SessionWithLastSets> {
  return request<{ data: SessionDetail, meta: { last_sets: LastSets[], records?: BrokenRecord[] } }>(`/api/sessions/${id}`, { signal })
    // records: missing from an answer cached before they came
    .then(answer => ({ session: answer.data, lastSets: answer.meta.last_sets, records: answer.meta.records ?? [] }))
}

export function useSession(id: string, language: string) {
  return useQuery({
    queryKey: sessionKeys.detail(id, language),
    queryFn: ({ signal }) => fetchSession(id, signal),
  })
}

/**
 * A soft delete: a copy still waiting on another phone gets 410 and does not
 * bring it back.
 */
export function deleteSession(id: string): Promise<void> {
  return request<void>(`/api/sessions/${id}`, { method: 'DELETE' })
}

/**
 * After a workout was saved, changed or deleted: every list of workouts, and
 * Home, whose week and suggested day depend on them.
 */
export function refreshWorkouts(queryClient: QueryClient): Promise<unknown> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: sessionKeys.all }),
    queryClient.invalidateQueries({ queryKey: homeKeys.all }),
  ])
}

/** A deleted workout: its cached copies go, in every language. */
export function forgetWorkout(queryClient: QueryClient, id: string): Promise<unknown> {
  queryClient.removeQueries({ queryKey: ['sessions', 'detail', id] })
  return refreshWorkouts(queryClient)
}

export function useDeleteSession(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => deleteSession(id),
    onSuccess: () => forgetWorkout(queryClient, id),
  })
}
