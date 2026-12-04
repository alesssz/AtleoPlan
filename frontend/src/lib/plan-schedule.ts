/*
 * Where a plan stands in its duration (backend Plan: `duration_weeks`,
 * `starts_on`), worked out on the device's calendar, as the server knows no
 * time zone. Weeks run from the start's weekday: a plan started on a Thursday
 * has weeks from Thursday to Wednesday.
 *
 * A plan with no duration has no schedule; one with a duration and no start
 * yet gets it from its first workout (backend SaveWorkoutSession).
 */
import type { TFunction } from 'i18next'
import { parseDayKey } from './calendar'

/** Only what the schedule reads, so a plan's summary and a whole plan both fit. */
interface Scheduled {
  duration_weeks: number | null
  starts_on: string | null
  duration_notice_dismissed: boolean
}

export interface PlanSchedule {
  weeks: number
  /** Local midnight of the first day. */
  start: Date
  /** Local midnight of the last day, the start plus the weeks less a day. */
  lastDay: Date
  /** 1 for the first week, `weeks` for the last; 0 before the start, past `weeks` after the end. */
  week: number
  /**
   * - `upcoming`: the start is still ahead.
   * - `running`: in any week but the last.
   * - `ending`: in the last week.
   * - `ended`: past the last day.
   */
  state: 'upcoming' | 'running' | 'ending' | 'ended'
}

const DAY_MS = 24 * 60 * 60 * 1000

/** Whole days from one local day to another, a change of daylight saving time included. */
function daysBetween(from: Date, to: Date): number {
  return Math.round((Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) - Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) / DAY_MS)
}

function addDays(day: Date, days: number): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() + days)
}

/**
 * @param today now, on the device
 * @returns null for a plan with no duration, or with no start yet
 */
export function planSchedule(plan: Omit<Scheduled, 'duration_notice_dismissed'>, today: Date): PlanSchedule | null {
  if (plan.duration_weeks === null) return null
  const start = parseDayKey(plan.starts_on)
  if (start === null) return null

  const weeks = plan.duration_weeks
  const lastDay = addDays(start, weeks * 7 - 1)
  const days = daysBetween(start, today)
  if (days < 0) return { weeks, start, lastDay, week: 0, state: 'upcoming' }

  const week = Math.floor(days / 7) + 1
  const state = week > weeks ? 'ended' : week === weeks ? 'ending' : 'running'
  return { weeks, start, lastDay, week, state }
}

/** Whether Home says the plan is ending: from its last week on, until dismissed. */
export function endingNoticeDue(plan: Scheduled, today: Date): PlanSchedule | null {
  const schedule = planSchedule(plan, today)
  if (schedule === null || plan.duration_notice_dismissed) return null
  return schedule.state === 'ending' || schedule.state === 'ended' ? schedule : null
}

/** A duration's months, when it is a whole number of them: 8 weeks → 2. */
export function wholeMonths(weeks: number): number | null {
  return weeks % 4 === 0 ? weeks / 4 : null
}

/** "8 weeks (2 months)", or "3 weeks". */
export function planLengthText(weeks: number, t: TFunction): string {
  const months = wholeMonths(weeks)
  return months === null ? t('plans.duration.weeks', { count: weeks }) : t('plans.duration.withMonths', { weeks, count: months })
}
