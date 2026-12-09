import { describe, expect, it } from 'vitest'
import type { HomeDay } from '@/api/home'
import type { CalendarSession } from '@/api/sessions'
import { planDayStats } from './plan-days'

function day(id: string, estimated_minutes = 55): HomeDay {
  return { id, name: id, exercises: 5, estimated_minutes }
}

function workout(dayId: string | null, started: string, minutes: number | null): CalendarSession {
  return { id: `${dayId}-${started}`, started_at: started, duration_seconds: minutes === null ? null : minutes * 60, plan_day_id: dayId }
}

describe('planDayStats', () => {
  it('counts each day\'s workouts by its id, the latest last, in the plan\'s order', () => {
    const stats = planDayStats([day('push'), day('pull'), day('legs')], [
      workout('pull', '2026-11-02T18:00:00Z', 50),
      workout('push', '2026-11-03T18:00:00Z', 60),
      workout(null, '2026-11-04T18:00:00Z', 30),
      workout('other-plan', '2026-11-05T18:00:00Z', 30),
      workout('push', '2026-11-06T18:00:00Z', 65),
    ])

    expect(stats.map(entry => [entry.day.id, entry.count, entry.lastStartedAt?.toISOString() ?? null, entry.averageMinutes])).toEqual([
      ['push', 2, '2026-11-06T18:00:00.000Z', 63],
      ['pull', 1, '2026-11-02T18:00:00.000Z', 50],
      ['legs', 0, null, null],
    ])
  })

  it('averages only the workouts with a duration', () => {
    const [push] = planDayStats([day('push')], [workout('push', '2026-11-03T18:00:00Z', null), workout('push', '2026-11-06T18:00:00Z', 40)])

    expect(push).toMatchObject({ count: 2, averageMinutes: 40 })
  })
})
