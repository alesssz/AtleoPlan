import { describe, expect, it, vi } from 'vitest'
import { endingNoticeDue, planSchedule, wholeMonths } from './plan-schedule'

/** Local midnight of a day, as the device sees it. */
function day(text: string): Date {
  const [year, month, date] = text.split('-').map(Number)
  return new Date(year ?? 0, (month ?? 1) - 1, date ?? 1)
}

/** A plan of 4 weeks from Monday 2 November 2026: its last day is Sunday 29 November. */
const plan = { duration_weeks: 4, starts_on: '2026-11-02', duration_notice_dismissed: false }

describe('planSchedule', () => {
  it('has none with no duration, or with no start yet', () => {
    expect(planSchedule({ duration_weeks: null, starts_on: '2026-11-02' }, day('2026-11-10'))).toBeNull()
    expect(planSchedule({ duration_weeks: 4, starts_on: null }, day('2026-11-10'))).toBeNull()
  })

  it('counts weeks from the start\'s weekday, the last day included', () => {
    expect(planSchedule(plan, day('2026-11-01'))).toMatchObject({ week: 0, state: 'upcoming' })
    expect(planSchedule(plan, day('2026-11-02'))).toMatchObject({ week: 1, state: 'running', weeks: 4 })
    expect(planSchedule(plan, day('2026-11-08'))).toMatchObject({ week: 1, state: 'running' })
    expect(planSchedule(plan, day('2026-11-23'))).toMatchObject({ week: 4, state: 'ending' })
    expect(planSchedule(plan, day('2026-11-29'))).toMatchObject({ week: 4, state: 'ending' })
    expect(planSchedule(plan, day('2026-11-30'))).toMatchObject({ week: 5, state: 'ended' })
    expect(planSchedule(plan, day('2026-11-10'))?.lastDay).toEqual(day('2026-11-29'))
  })

  it('counts whole days across a change of daylight saving time', () => {
    // Clocks go back on 25 October 2026 in Rome: that day has 25 hours. Node
    // reads TZ at each date, so the test is the same on any computer
    vi.stubEnv('TZ', 'Europe/Rome')
    try {
      const autumn = { duration_weeks: 1, starts_on: '2026-10-19' }

      expect(planSchedule(autumn, new Date(2026, 9, 25, 23, 30))).toMatchObject({ week: 1, state: 'ending' })
      expect(planSchedule(autumn, new Date(2026, 9, 26, 0, 30))).toMatchObject({ week: 2, state: 'ended' })
    }
    finally {
      vi.unstubAllEnvs()
    }
  })
})

describe('endingNoticeDue', () => {
  it('is due from the last week on, until dismissed', () => {
    expect(endingNoticeDue(plan, day('2026-11-22'))).toBeNull()
    expect(endingNoticeDue(plan, day('2026-11-23'))).toMatchObject({ state: 'ending' })
    expect(endingNoticeDue(plan, day('2026-12-20'))).toMatchObject({ state: 'ended' })
    expect(endingNoticeDue({ ...plan, duration_notice_dismissed: true }, day('2026-11-23'))).toBeNull()
  })
})

describe('wholeMonths', () => {
  it('gives the months of a duration in fours', () => {
    expect([wholeMonths(4), wholeMonths(8), wholeMonths(12), wholeMonths(6)]).toEqual([1, 2, 3, null])
  })
})
