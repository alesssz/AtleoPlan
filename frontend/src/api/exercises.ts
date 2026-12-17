/*
 * The exercise library's API: the paged list, one exercise, personal exercises
 * and their photos, Duplicate as mine.
 *
 * Texts come in the request's language, so the language is in every key:
 * switching it reads the library again instead of showing stale names.
 */
import { keepPreviousData, queryOptions, useInfiniteQuery, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import type { Equipment } from '@/api/equipment'
import type { Muscle } from '@/api/muscles'
import { planKeys } from '@/api/plans'
import { sessionKeys } from '@/api/sessions'
import { nextPageOf, request, requestData, upload, type Paginated } from '@/lib/http'

/** backend app/Enums/LoggingType.php */
export type LoggingType = 'weight_reps' | 'reps' | 'time' | 'distance'

/** In the order the editor offers them. */
export const LOGGING_TYPES: readonly LoggingType[] = ['weight_reps', 'reps', 'time', 'distance']

export interface ExerciseMuscle extends Muscle {
  role: 'primary' | 'secondary'
}

/**
 * Both addresses are paths on the app's own origin; until the server's queue
 * has made the smaller copies, both are the original's.
 */
export interface ExercisePhoto {
  id: number
  /** At most 1600 px, for the exercise's page. */
  url: string
  /** At most 400 px, for lists, plans and workout mode. */
  thumb_url: string
}

/** The backend's limits. */
export const MAX_PHOTOS = 5

export const MAX_PHOTO_BYTES = 10 * 1024 * 1024

/** No HEIC: the server cannot read it. */
export const PHOTO_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp']

/** As sent by the backend's ExerciseResource. */
export interface Exercise {
  id: number
  /** In the user's language when it exists, English otherwise. */
  name: string
  aliases: string[]
  description: string | null
  instructions: string[]
  logging_type: LoggingType
  youtube_url: string | null
  /** The Mine badge and the Edit button. */
  is_mine: boolean
  equipment: Equipment | null
  /** Primary ones first. */
  muscles: ExerciseMuscle[]
  /** The first is the cover. */
  photos: ExercisePhoto[]
}

export type ExerciseSource = 'all' | 'mine' | 'public'

/** Empty fields mean no filter. */
export interface ExerciseFilters {
  search?: string
  /** A muscle's slug: exercises with it as a primary muscle. */
  muscle?: string
  equipment?: string
  source?: ExerciseSource
}

export type ExercisePage = Paginated<Exercise>

/** backend StoreExerciseRequest; an update may send only some fields. */
export interface ExerciseInput {
  name: string
  /** null empties it. */
  description?: string | null
  instructions?: string[] | null
  logging_type?: LoggingType
  equipment_id?: number | null
  /** YouTube only: the backend refuses any other address. */
  youtube_url?: string | null
  /** The complete list: muscles left out are removed. */
  muscles?: { id: number, role: 'primary' | 'secondary' }[]
}

/** The backend allows up to 100. */
export const EXERCISES_PER_PAGE = 50

/**
 * `all` covers every list and every exercise, in every language; `detailOf`
 * every language of one exercise.
 */
export const exerciseKeys = {
  all: ['exercises'] as const,
  list: (filters: ExerciseFilters, language: string) => ['exercises', 'list', language, filters] as const,
  detailOf: (id: number) => ['exercises', 'detail', id] as const,
  detail: (id: number, language: string) => [...exerciseKeys.detailOf(id), language] as const,
}

/** "filter[search]=panca&page=2&per_page=50", in spatie/laravel-query-builder's form. */
export function exerciseListQuery(filters: ExerciseFilters, page: number): string {
  const params = new URLSearchParams()
  const search = filters.search?.trim()
  if (search) params.set('filter[search]', search)
  if (filters.muscle) params.set('filter[muscle]', filters.muscle)
  if (filters.equipment) params.set('filter[equipment]', filters.equipment)
  // 'all' is the backend's default
  if (filters.source && filters.source !== 'all') params.set('filter[source]', filters.source)
  params.set('page', String(page))
  params.set('per_page', String(EXERCISES_PER_PAGE))
  return params.toString()
}

export function fetchExercisePage(filters: ExerciseFilters, page: number, signal?: AbortSignal): Promise<ExercisePage> {
  return request<ExercisePage>(`/api/exercises?${exerciseListQuery(filters, page)}`, { signal })
}

export function useExercises(filters: ExerciseFilters, language: string) {
  return useInfiniteQuery({
    queryKey: exerciseKeys.list(filters, language),
    queryFn: ({ pageParam, signal }) => fetchExercisePage(filters, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: nextPageOf,
    // The previous list stays (dimmed by the page) while the new filters
    // load, so the screen does not jump at each letter typed
    placeholderData: keepPreviousData,
  })
}

/** Shared by the exercise's page and the plan editor's `?add=`. */
export function exerciseQuery(id: number, language: string) {
  return queryOptions({
    queryKey: exerciseKeys.detail(id, language),
    queryFn: ({ signal }) => requestData<Exercise>(`/api/exercises/${id}`, { signal }),
  })
}

export function useExercise(id: number, language: string) {
  return useQuery(exerciseQuery(id, language))
}

/** After a new exercise: only the library's lists, since no plan or workout has it yet. */
function refreshLibrary(queryClient: QueryClient): Promise<unknown> {
  return queryClient.invalidateQueries({ queryKey: exerciseKeys.all })
}

/**
 * After a change to an exercise already in use: a plan's items, a workout's
 * exercises and Progress (under the workouts' key) embed it whole, and would
 * show its old name and photos until they went stale, or for a week offline.
 */
function refreshExercise(queryClient: QueryClient): Promise<unknown> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: exerciseKeys.all }),
    queryClient.invalidateQueries({ queryKey: planKeys.all }),
    queryClient.invalidateQueries({ queryKey: sessionKeys.all }),
  ])
}

/** In the request's language. */
export function useCreateExercise() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ExerciseInput) =>
      requestData<Exercise>('/api/exercises', { method: 'POST', body: input }),
    onSuccess: () => refreshLibrary(queryClient),
  })
}

/** Only the fields sent change. */
export function useUpdateExercise(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: Partial<ExerciseInput>) =>
      requestData<Exercise>(`/api/exercises/${id}`, { method: 'PATCH', body: input }),
    onSuccess: () => refreshExercise(queryClient),
  })
}

/** A soft delete on the backend; every cached copy of it goes, in any language. */
export function useDeleteExercise(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => request<void>(`/api/exercises/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: exerciseKeys.detailOf(id) })
      return refreshExercise(queryClient)
    },
  })
}

/**
 * A public exercise copied as the user's own, photos included, in the app's
 * language.
 */
export function useDuplicateExercise(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () =>
      requestData<Exercise>(`/api/exercises/${id}/duplicate`, { method: 'POST' }),
    onSuccess: () => refreshLibrary(queryClient),
  })
}

export interface PhotoUpload {
  file: File
  /** The share sent, from 0 to 1. */
  onProgress?: (share: number) => void
}

/** Multipart, with progress. */
export function useUploadExercisePhoto(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ file, onProgress }: PhotoUpload) => {
      const form = new FormData()
      form.append('photo', file)
      return upload<{ data: ExercisePhoto }>(`/api/exercises/${id}/photos`, form, onProgress).then(answer => answer.data)
    },
    onSuccess: () => refreshExercise(queryClient),
  })
}

export function useDeleteExercisePhoto(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (photoId: number) => request<void>(`/api/exercises/${id}/photos/${photoId}`, { method: 'DELETE' }),
    onSuccess: () => refreshExercise(queryClient),
  })
}

/** The cover first; every photo of the exercise, once. */
export function useReorderExercisePhotos(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (ids: number[]) =>
      requestData<ExercisePhoto[]>(`/api/exercises/${id}/photos`, { method: 'PUT', body: { ids } }),
    onSuccess: () => refreshExercise(queryClient),
  })
}
