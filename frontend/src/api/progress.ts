/*
 * Progress's numbers that need the server: the working sets per muscle group
 * (GET /api/progress/muscle-sets). The weeks come from the calendar's answer.
 */
import { useQuery } from '@tanstack/react-query'
import type { Muscle } from '@/api/muscles'
import { sessionKeys } from '@/api/sessions'
import type { Span } from '@/lib/calendar'
import { request } from '@/lib/http'

export interface MuscleSets {
  muscle: Muscle
  /** Working sets, warm-ups left out. */
  sets: number
}

export const progressKeys = {
  // Under the workouts' key, so a workout saved or deleted refreshes them too.
  // The language is in it: the muscles' names come in it
  muscleSets: (span: Span, language: string) => [...sessionKeys.all, 'muscle-sets', span.from.toISOString(), span.to.toISOString(), language] as const,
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
