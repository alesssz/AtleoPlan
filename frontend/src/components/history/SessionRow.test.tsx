import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import type { WorkoutSession } from '@/api/sessions'
import { SessionRow } from './SessionRow'

const TODAY = new Date(2026, 11, 1)

function session(startedAt: Date): WorkoutSession {
  return {
    id: 's1',
    plan_id: null,
    day_name: 'Push',
    started_at: startedAt.toISOString(),
    finished_at: new Date(startedAt.getTime() + 60 * 60 * 1000).toISOString(),
    sets_done: 12,
  }
}

function box(startedAt: Date, withMonth: boolean): string[] {
  render(
    <MemoryRouter>
      <SessionRow session={session(startedAt)} withMonth={withMonth} today={TODAY} />
    </MemoryRouter>,
  )
  const link = screen.getByRole('link')
  return Array.from(link.firstElementChild?.children ?? [], part => part.textContent ?? '')
}

describe('SessionRow', () => {
  it('gives the weekday and the day, under a heading that names the month', () => {
    expect(box(new Date(2026, 10, 30, 18), false)).toEqual(['Mon', '30'])
  })

  it('adds the month where no heading names it', () => {
    expect(box(new Date(2026, 10, 30, 18), true)).toEqual(['Mon', '30', 'Nov'])
  })

  it('puts a year other than this one in place of the weekday', () => {
    expect(box(new Date(2025, 11, 28, 18), true)).toEqual(['2025', '28', 'Dec'])
  })
})
