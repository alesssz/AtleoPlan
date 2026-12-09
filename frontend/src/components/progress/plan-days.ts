/*
 * The active plan's days on Progress's Overview: how often each was done, when
 * last, and how long it took against its estimate. From the calendar's year
 * and Home's days, already read: no request of its own.
 */
import type { HomeDay } from '@/api/home'
import type { CalendarSession } from '@/api/sessions'

export interface PlanDayStats {
  day: HomeDay
  /** Workouts of this day in the sessions given. */
  count: number
  /** Null when never done. */
  lastStartedAt: Date | null
  /** The mean of the workouts with a duration; null with none. */
  averageMinutes: number | null
}

/**
 * In the plan's order. A day is counted by its id, so a day renamed keeps its
 * workouts and another plan's day with the same name counts none.
 *
 * @param sessions oldest first, as the calendar sends them
 */
export function planDayStats(days: HomeDay[], sessions: CalendarSession[]): PlanDayStats[] {
  return days.map((day) => {
    const own = sessions.filter(session => session.plan_day_id === day.id)
    const durations = own.flatMap(session => session.duration_seconds === null ? [] : [session.duration_seconds])
    const last = own.at(-1)
    return {
      day,
      count: own.length,
      lastStartedAt: last === undefined ? null : new Date(last.started_at),
      averageMinutes: durations.length === 0 ? null : Math.round(durations.reduce((sum, seconds) => sum + seconds, 0) / durations.length / 60),
    }
  })
}
