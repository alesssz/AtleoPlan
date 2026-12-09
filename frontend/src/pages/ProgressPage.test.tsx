/*
 * Progress's tabs and its Overview, with the real layout and a fake API. The
 * workouts are placed in the weeks around today, whatever day the tests run.
 */
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { HomeData } from '@/api/home'
import type { CalendarSession } from '@/api/sessions'
import { lastWeeks } from '@/components/progress/weeks'
import { type FakeAnswer, fakeApi, ok, renderRoutes, signedInAs } from '@/test/auth-helpers'
import { testPlanSummary } from '@/test/plan-helpers'
import { HistoryPage } from './HistoryPage'
import { ProgressLayout } from './ProgressLayout'
import { ProgressPage } from './ProgressPage'

// jsdom draws no chart, and Recharts loaded lazily by one test would land in
// the next, slowing it past its time limit: the numbers are read from the
// list for screen readers instead
vi.mock('@/components/progress/WeeksChart', () => ({ default: () => null }))

const routes = [
  {
    path: 'progress',
    element: <ProgressLayout />,
    children: [
      { index: true, element: <ProgressPage /> },
      { path: 'history', element: <HistoryPage /> },
    ],
  },
  { path: '/', element: <p>home</p> },
]

/** The last 3 weeks, this one last. */
const [twoWeeksAgo, lastWeek, thisWeek] = lastWeeks(new Date(), 3)

/** A workout on the week's Tuesday at 18:00, local. */
function workoutIn(week: { from: Date }, id: string, minutes: number, dayId: string | null = null): CalendarSession {
  const started = new Date(week.from.getFullYear(), week.from.getMonth(), week.from.getDate() + 1, 18)
  return { id, started_at: started.toISOString(), duration_seconds: minutes * 60, plan_day_id: dayId }
}

function homeAnswer(changes: Partial<HomeData> = {}): FakeAnswer {
  return ok({ active_plan: null, days: [], suggested_day_id: null, last_day: null, open_session: null, recent_sessions: [], ...changes })
}

function answers(sessions: CalendarSession[], home: FakeAnswer = homeAnswer()): Record<string, FakeAnswer> {
  return {
    'GET /api/user': signedInAs(),
    'GET /api/home': home,
    'GET /api/sessions/calendar': ok(sessions),
    'GET /api/progress/muscle-sets': {
      status: 200,
      body: { data: [{ muscle: { id: 3, slug: 'chest', name: 'chest' }, sets: 12 }, { muscle: { id: 7, slug: 'lats', name: 'lats' }, sets: 6 }] },
    },
    'GET /api/sessions': { status: 200, body: { data: [], meta: { current_page: 1, last_page: 1, total: 0 } } },
  }
}

describe('ProgressPage', () => {
  it('opens on the Overview: this week, the streak, the last 12 weeks, the sets per muscle group', async () => {
    const fake = fakeApi(answers([
      workoutIn(twoWeeksAgo!, 'a', 50),
      workoutIn(lastWeek!, 'b', 60),
      workoutIn(thisWeek!, 'c', 45),
      workoutIn(thisWeek!, 'd', 30),
    ]))
    renderRoutes(routes, '/progress')

    const tabs = await screen.findByRole('tablist', { name: 'Progress' })
    expect(within(tabs).getAllByRole('tab').map(tab => tab.textContent)).toEqual(['Overview', 'Exercises', 'Records', 'History'])
    expect(within(tabs).getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true')

    const week = await screen.findByRole('region', { name: 'This week' })
    expect(within(week).getByText('Workouts').nextElementSibling).toHaveTextContent('2')
    expect(within(week).getByText('Time').nextElementSibling).toHaveTextContent('1 hr 15 min')
    expect(week).toHaveTextContent('3 weeks in a row with a workout')

    const weeks = screen.getByRole('region', { name: 'The last 12 weeks' })
    const rows = within(weeks).getAllByRole('listitem')
    expect(rows).toHaveLength(12)
    expect(rows.at(-1)).toHaveTextContent('2 workouts · 1 hr 15 min')
    expect(rows.at(-4)).toHaveTextContent('0 workouts')

    const muscles = await screen.findByRole('region', { name: 'Sets per muscle group' })
    expect(within(muscles).getAllByRole('listitem').map(row => row.textContent)).toEqual(['chest12 sets12', 'lats6 sets6'])
    // A year of weeks, for the streak; the sets of this week only
    const paths = fake.mock.calls.map(([path]) => path)
    expect(paths).toContain(`/api/progress/muscle-sets?from=${encodeURIComponent(thisWeek!.from.toISOString())}&to=${encodeURIComponent(thisWeek!.to.toISOString())}`)
    expect(paths.find(path => path.startsWith('/api/sessions/calendar'))).toContain(`from=${encodeURIComponent(lastWeeks(new Date(), 52)[0]!.from.toISOString())}`)
  })

  it('ends with the active plan\'s days: how often, when last, the minutes against the estimate', async () => {
    const plan = testPlanSummary({ name: 'Push Pull Legs' })
    const days = [
      { id: 'push', name: 'Push', exercises: 5, estimated_minutes: 55 },
      { id: 'pull', name: 'Pull', exercises: 5, estimated_minutes: 50 },
      { id: 'legs', name: 'Legs', exercises: 4, estimated_minutes: 0 },
    ]
    fakeApi(answers([
      workoutIn(lastWeek!, 'a', 60, 'push'),
      workoutIn(thisWeek!, 'b', 64, 'push'),
      workoutIn(thisWeek!, 'c', 30),
    ], homeAnswer({ active_plan: plan, days })))
    renderRoutes(routes, '/progress')

    const card = await screen.findByRole('region', { name: 'The active plan\'s days' })
    expect(card).toHaveTextContent('Push Pull Legs, over the last year')
    const rows = within(card).getAllByRole('listitem')
    expect(rows.map(row => row.textContent)).toEqual([
      expect.stringMatching(/^Push2 times · .+62 minon average · estimate 55 min$/),
      'PullNot done yetestimate 50 min',
      'LegsNot done yet',
    ])
  })

  it('shows no plan days without an active plan', async () => {
    fakeApi(answers([workoutIn(thisWeek!, 'c', 45)]))
    renderRoutes(routes, '/progress')

    expect(await screen.findByRole('region', { name: 'This week' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'The active plan\'s days' })).not.toBeInTheDocument()
  })

  it('leads to Home before the first workout', async () => {
    fakeApi(answers([]))
    renderRoutes(routes, '/progress')

    expect(await screen.findByRole('heading', { name: 'Your progress starts with the first workout' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Start a workout' })).toHaveAttribute('href', '/')
  })

  it('opens History as a tab of its own address, and back', async () => {
    fakeApi(answers([workoutIn(thisWeek!, 'c', 45)]))
    const { router } = renderRoutes(routes, '/progress')

    await userEvent.click(await screen.findByRole('tab', { name: 'History' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/progress/history'))
    expect(screen.getByRole('tab', { name: 'History' })).toHaveAttribute('aria-selected', 'true')
    expect(await screen.findByRole('heading', { name: 'No workouts yet' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('tab', { name: 'Overview' }))
    expect(await screen.findByRole('region', { name: 'This week' })).toBeInTheDocument()
  })
})
