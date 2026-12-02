/*
 * Progress's weeks, worked out on the phone from GET /api/sessions/calendar:
 * only the device knows where its week begins. Monday to Monday at local
 * midnight, as Home's calendar.
 */
import type { CalendarSession } from '@/api/sessions'
import { inSpan, spanOf, type Span } from '@/lib/calendar'

export interface WeekTotals extends Span {
  workouts: number
  /** Time trained, pauses left out. */
  seconds: number
}

/**
 * The `count` weeks up to the one containing `today`, oldest first.
 */
export function lastWeeks(today: Date, count: number): Span[] {
  const thisWeek = spanOf('week', today)
  return Array.from({ length: count }, (_, index) => {
    const back = count - 1 - index
    const from = new Date(thisWeek.from.getFullYear(), thisWeek.from.getMonth(), thisWeek.from.getDate() - 7 * back)
    return { from, to: new Date(from.getFullYear(), from.getMonth(), from.getDate() + 7) }
  })
}

/**
 * Each week's workouts and time.
 * @param weeks oldest first, back to back
 */
export function weekTotals(sessions: readonly CalendarSession[], weeks: readonly Span[]): WeekTotals[] {
  const totals = weeks.map(week => ({ ...week, workouts: 0, seconds: 0 }))
  for (const session of sessions) {
    const started = new Date(session.started_at)
    const week = totals.find(total => inSpan(started, total))
    if (!week) continue
    week.workouts++
    week.seconds += session.duration_seconds ?? 0
  }
  return totals
}

export interface Streak {
  /** Weeks in a row with at least one workout. */
  weeks: number
  /** Every week given has one: the streak may go back further. */
  atLeast: boolean
}

/**
 * The weeks in a row with a workout, up to this week, the last given. This
 * week counts once it has one, and breaks nothing until it is over: on Monday
 * morning last week's streak still stands.
 * @param weeks oldest first, ending with this week
 */
export function streakOf(weeks: readonly WeekTotals[]): Streak {
  let end = weeks.length - 1
  if (end >= 0 && weeks[end]!.workouts === 0) end--
  let start = end
  while (start >= 0 && weeks[start]!.workouts > 0) start--
  return { weeks: end - start, atLeast: start < 0 && end >= 0 }
}
