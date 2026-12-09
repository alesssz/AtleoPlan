import { describe, expect, it } from 'vitest'
import type { CalendarSession } from '@/api/sessions'
import { lastWeeks, streakOf, weekTotals, type WeekTotals } from './weeks'

/** Wednesday 2 December 2026, 10:00 on the device. */
const TODAY = new Date(2026, 11, 2, 10)

function workout(started: Date, minutes = 60): CalendarSession {
  return { id: started.toISOString(), started_at: started.toISOString(), duration_seconds: minutes * 60, plan_day_id: null }
}

/** Weeks with these workouts, oldest first. */
function weeksWith(counts: number[]): WeekTotals[] {
  return counts.map((workouts, index) => ({ from: new Date(2026, 0, 5 + 7 * index), to: new Date(2026, 0, 12 + 7 * index), workouts, seconds: 0 }))
}

describe('lastWeeks', () => {
  it('gives the weeks up to this one, Monday to Monday at midnight, oldest first', () => {
    const weeks = lastWeeks(TODAY, 3)

    expect(weeks.map(week => [week.from, week.to])).toEqual([
      [new Date(2026, 10, 16), new Date(2026, 10, 23)],
      [new Date(2026, 10, 23), new Date(2026, 10, 30)],
      [new Date(2026, 10, 30), new Date(2026, 11, 7)],
    ])
  })

  it('keeps midnight across a change of the clocks', () => {
    // Europe changes on Sunday 25 October 2026; on any zone the days are the calendar's
    const weeks = lastWeeks(new Date(2026, 9, 28), 2)

    expect(weeks[0]!.from).toEqual(new Date(2026, 9, 19))
    expect(weeks[1]!.from).toEqual(new Date(2026, 9, 26))
  })
})

describe('weekTotals', () => {
  it('counts each week\'s workouts and time, by the device\'s days', () => {
    const weeks = lastWeeks(TODAY, 2)
    const totals = weekTotals([
      // Sunday night: still last week
      workout(new Date(2026, 10, 29, 23, 30), 45),
      workout(new Date(2026, 10, 30, 7), 60),
      workout(new Date(2026, 11, 1, 18), 30),
      // Before the weeks shown
      workout(new Date(2026, 10, 20, 18)),
    ], weeks)

    expect(totals.map(week => [week.workouts, week.seconds])).toEqual([[1, 45 * 60], [2, 90 * 60]])
  })
})

describe('streakOf', () => {
  it('counts the weeks in a row up to this one', () => {
    expect(streakOf(weeksWith([1, 0, 2, 1, 3]))).toEqual({ weeks: 3, atLeast: false })
  })

  it('lets this week, still empty, break nothing', () => {
    expect(streakOf(weeksWith([0, 1, 1, 0]))).toEqual({ weeks: 2, atLeast: false })
  })

  it('is over when last week had no workout', () => {
    expect(streakOf(weeksWith([1, 1, 0, 0]))).toEqual({ weeks: 0, atLeast: false })
    expect(streakOf(weeksWith([1, 0, 1]))).toEqual({ weeks: 1, atLeast: false })
  })

  it('says when it may go back further than the weeks given', () => {
    expect(streakOf(weeksWith([1, 1, 1]))).toEqual({ weeks: 3, atLeast: true })
    expect(streakOf(weeksWith([1, 1, 0]))).toEqual({ weeks: 2, atLeast: true })
  })

  it('has none with no workouts', () => {
    expect(streakOf(weeksWith([0, 0]))).toEqual({ weeks: 0, atLeast: false })
    expect(streakOf([])).toEqual({ weeks: 0, atLeast: false })
  })
})
