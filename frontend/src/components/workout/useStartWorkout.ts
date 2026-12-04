/*
 * The one way a workout starts, from the plan's page or Home. Home has only
 * the days' names, so the plan is read first, from the cache when there.
 * Offline, the workout starts with the plan's targets alone.
 */
import { onlineManager, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { useCurrentUser, useWeightUnit } from '@/api/auth'
import { planQuery, type Plan, type PlanDay } from '@/api/plans'
import { lastSetsQuery, type LastSets } from '@/api/sessions'
import { storeActiveSession } from './session-storage'
import { startFreeSession, startSession, type ActiveSession } from './workout-session'

/**
 * The user's rest when an exercise sets none and the user is not loaded
 * yet: the backend's own default (users.default_rest_seconds).
 */
export const FALLBACK_REST_SECONDS = 90

export interface StartWorkout {
  /** True from the tap until workout mode opens. */
  starting: boolean
  /** True when the plan could not be read (offline, never opened before). */
  failed: boolean
  /** Starts a day of a plan already loaded (the plan's page). */
  startDay: (plan: Plan, day: PlanDay) => Promise<void>
  /** Starts a day of a plan known by its id only (Home): reads the plan first. */
  startPlanDay: (planId: string, dayId: string) => Promise<void>
  /** Starts a workout with no plan and no exercises yet (Home's Free workout). */
  startFree: () => void
}

/** The steps that start a workout, and whether they are running. */
export function useStartWorkout(): StartWorkout {
  const { i18n } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  // Already cached: RequireAuth asked before any page opened
  const { data: user } = useCurrentUser()
  const [starting, setStarting] = useState(false)
  const [failed, setFailed] = useState(false)
  const unit = useWeightUnit()
  const defaultRestSeconds = user?.default_rest_seconds ?? FALLBACK_REST_SECONDS

  function open(session: ActiveSession) {
    storeActiveSession(session)
    void navigate(`/session/${session.id}`)
  }

  /**
   * The server's when it answers, since a workout may have been done on
   * another device; else the copy read ahead (usePrepareWorkouts); else none,
   * and the Last column stays empty.
   */
  async function readLastSets(exerciseIds: number[]): Promise<LastSets[]> {
    if (exerciseIds.length === 0) return []
    const query = lastSetsQuery(exerciseIds)
    const kept = () => queryClient.getQueryData(query.queryKey) ?? []
    // Offline the request would wait for the network
    if (!onlineManager.isOnline()) return kept()
    // No retries: the gym's network must not hold the start
    return queryClient.fetchQuery({ ...query, retry: false }).catch(kept)
  }

  async function startDay(plan: Plan, day: PlanDay) {
    setStarting(true)
    const lastSets = await readLastSets(day.items.map(item => item.exercise_id))
    open(startSession(plan, day, { unit, defaultRestSeconds, lastSets, language: i18n.language, now: new Date() }))
  }

  async function startPlanDay(planId: string, dayId: string) {
    setStarting(true)
    setFailed(false)
    try {
      const query = planQuery(planId, i18n.language)
      // Offline, a request for a plan never opened would wait for the network
      // with the button spinning: better to say at once that it cannot start
      if (!onlineManager.isOnline() && queryClient.getQueryData(query.queryKey) === undefined) {
        throw new Error('plan not cached')
      }
      // The cached plan even when stale, read again in the background: the
      // gym's network must not hold the start
      const plan = await queryClient.ensureQueryData({ ...query, revalidateIfStale: true })
      // The day, found in the plan; it may have been deleted on another device
      const day = plan.days.find(candidate => candidate.id === dayId)
      if (!day) throw new Error('day not found')
      await startDay(plan, day)
    }
    catch {
      setStarting(false)
      setFailed(true)
    }
  }

  function startFree() {
    open(startFreeSession(new Date()))
  }

  return { starting, failed, startDay, startPlanDay, startFree }
}
