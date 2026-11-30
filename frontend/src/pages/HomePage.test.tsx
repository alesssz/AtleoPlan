import { onlineManager, type QueryClient } from '@tanstack/react-query'
import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import type { HomeData } from '@/api/home'
import { planKeys, type PlanSummary } from '@/api/plans'
import type { WorkoutSession } from '@/api/sessions'
import { loadActiveSession, loadFinished, storeActiveSession } from '@/components/workout/session-storage'
import { startSession, workoutReducer } from '@/components/workout/workout-session'
import { dayKey } from '@/lib/calendar'
import { fakeApi, renderRoutes, sentBody, signedInAs, type FakeAnswer } from '@/test/auth-helpers'
import { testPlan, testPlanSummary } from '@/test/plan-helpers'
import { HomePage } from './HomePage'

/** Refreshes a query as a later visit would, and lets the page draw what came: TanStack Query tells it on the next task. */
async function refresh(queryClient: QueryClient, queryKey: readonly unknown[]) {
  await act(async () => {
    await queryClient.refetchQueries({ queryKey })
    await new Promise(resolve => setTimeout(resolve, 0))
  })
}

const routes = [
  { path: '/', element: <HomePage /> },
  { path: 'session/:id', element: <p>workout mode</p> },
  { path: 'session/:id/summary', element: <p>the summary</p> },
]

/** A workout finished today at the current time, with its totals. */
function today(changes: Partial<WorkoutSession> = {}): WorkoutSession {
  const now = new Date().toISOString()
  return { id: 'w-1', plan_id: 'plan-ppl', day_name: 'Day A – Push', started_at: now, finished_at: now, duration_seconds: 2700, sets_done: 8, ...changes }
}

/** GET /api/home: the test plan active, Day A done last, Day B suggested. */
function homeAnswer(changes: Partial<HomeData> = {}) {
  const data: HomeData = {
    active_plan: testPlanSummary(),
    days: [
      { id: 'day-a', name: 'Day A – Push', exercises: 3, estimated_minutes: 25 },
      { id: 'day-b', name: 'Day B – Legs', exercises: 1, estimated_minutes: 8 },
    ],
    suggested_day_id: 'day-b',
    last_day: { id: 'day-a', name: 'Day A – Push', finished_at: new Date().toISOString() },
    open_session: null,
    recent_sessions: [],
    ...changes,
  }
  return { status: 200, body: { data } }
}

/** The answers Start needs: the whole plan, and no sets from last time. */
const startAnswers = {
  'GET /api/plans/plan-ppl': { status: 200, body: { data: testPlan() } },
  'GET /api/sessions/last-sets': { status: 200, body: { data: [] } },
}

// The online state is TanStack Query's, shared by every test
afterEach(() => {
  onlineManager.setOnline(true)
})

describe('HomePage', () => {
  it('shows the active plan with the suggested day, and starts it', async () => {
    const fake = fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/home': homeAnswer(), ...startAnswers })
    const { router } = renderRoutes(routes, '/')

    const card = await screen.findByRole('region', { name: 'Push Pull Legs' })
    // Each day a tile with its numbers: the suggested one chosen, the last one done marked
    const days = within(card).getByRole('list', { name: 'The plan\'s days' })
    const dayB = within(days).getByRole('button', { name: /Day B – Legs/ })
    expect(dayB).toHaveAttribute('aria-pressed', 'true')
    expect(dayB).toHaveTextContent('Suggested')
    expect(dayB).toHaveTextContent('1 exercise · about 8 min')
    const dayA = within(days).getByRole('button', { name: /Day A – Push/ })
    expect(dayA).toHaveAttribute('aria-pressed', 'false')
    expect(dayA).toHaveTextContent('Last time')
    expect(dayA).toHaveTextContent('3 exercises · about 25 min')

    await userEvent.click(within(card).getByRole('button', { name: 'Start Day B – Legs' }))

    // The whole plan was read, then workout mode opened on Day B
    expect(await screen.findByText('workout mode')).toBeInTheDocument()
    const session = loadActiveSession()
    expect(router.state.location.pathname).toBe(`/session/${session?.id}`)
    expect(session?.day_name).toBe('Day B – Legs')
    expect(fake.mock.calls.map(([path]) => path)).toContain('/api/sessions/last-sets?exercises=40')
  })

  it('chooses another day with its tile; Start then starts that one', async () => {
    fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/home': homeAnswer(), ...startAnswers })
    renderRoutes(routes, '/')

    const card = await screen.findByRole('region', { name: 'Push Pull Legs' })
    const days = within(card).getByRole('list', { name: 'The plan\'s days' })
    await userEvent.click(within(days).getByRole('button', { name: /Day A – Push/ }))

    // Day A chosen; Day B keeps its "Suggested", as a suggestion only
    expect(within(days).getByRole('button', { name: /Day A – Push/ })).toHaveAttribute('aria-pressed', 'true')
    expect(within(days).getByRole('button', { name: /Day B – Legs/ })).toHaveAttribute('aria-pressed', 'false')

    await userEvent.click(within(card).getByRole('button', { name: 'Start Day A – Push' }))
    expect(await screen.findByText('workout mode')).toBeInTheDocument()
    expect(loadActiveSession()?.day_name).toBe('Day A – Push')
  })

  it('shows a long plan as a menu and the chosen day between its neighbours', async () => {
    const days = Array.from({ length: 9 }, (_, index) => ({ id: `day-${index + 1}`, name: `Day ${index + 1}`, exercises: 4, estimated_minutes: 30 }))
    fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/home': homeAnswer({ days, suggested_day_id: 'day-5', last_day: { id: 'day-4', name: 'Day 4', finished_at: new Date().toISOString() } }) })
    renderRoutes(routes, '/')

    const card = await screen.findByRole('region', { name: 'Push Pull Legs' })
    expect(within(card).queryByRole('list', { name: 'The plan\'s days' })).not.toBeInTheDocument()
    // Every day in the menu, the suggested and the last one done said so
    const menu = within(card).getByRole('combobox', { name: 'Day to start' })
    expect(menu).toHaveValue('day-5')
    expect(within(menu).getAllByRole('option')).toHaveLength(9)
    expect(within(menu).getByRole('option', { name: 'Day 5 · Suggested' })).toBeInTheDocument()
    expect(within(menu).getByRole('option', { name: 'Day 4 · Last time' })).toBeInTheDocument()
    // Only three tiles: the chosen day, and the days before and after it
    const tiles = within(card).getAllByRole('button', { pressed: false }).concat(within(card).getAllByRole('button', { pressed: true }))
    expect(tiles.map(tile => tile.textContent?.match(/Day \d/)?.[0]).sort()).toEqual(['Day 4', 'Day 5', 'Day 6'])
    expect(within(card).getByRole('button', { pressed: true })).toHaveTextContent('Suggested')
    expect(within(card).getByRole('button', { name: /Day 4/ })).toHaveTextContent('Last time')
    // The numbers only on the chosen day
    expect(within(card).getByRole('button', { pressed: true })).toHaveTextContent('4 exercises · about 30 min')
    expect(within(card).getByRole('button', { name: /Day 4/ })).not.toHaveTextContent('exercises')

    // A neighbour chooses itself, and the window moves
    await userEvent.click(within(card).getByRole('button', { name: /After.*Day 6/ }))
    expect(menu).toHaveValue('day-6')
    expect(within(card).getByRole('button', { pressed: true })).toHaveTextContent('Day 6')
    expect(within(card).getByRole('button', { name: /After.*Day 7/ })).toBeInTheDocument()
    expect(within(card).getByRole('button', { name: 'Start Day 6' })).toBeInTheDocument()

    // Around the cycle: before the first day is the last
    await userEvent.selectOptions(menu, 'day-1')
    expect(within(card).getByRole('button', { name: /Before.*Day 9/ })).toBeInTheDocument()
    expect(within(card).getByRole('button', { name: /After.*Day 2/ })).toBeInTheDocument()
    expect(within(card).getByRole('button', { name: 'Start Day 1' })).toBeInTheDocument()
  })

  it('says so when the plan cannot be read to start', async () => {
    fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/home': homeAnswer(), 'GET /api/plans/plan-ppl': 'network' })
    renderRoutes(routes, '/')

    await userEvent.click(await screen.findByRole('button', { name: /^Start Day/ }))

    expect(await screen.findByRole('alert')).toHaveTextContent('The plan could not be loaded.')
    expect(loadActiveSession()).toBeNull()
  })

  it('starts offline from the plan kept on the phone, even an old copy', async () => {
    const fake = fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/home': homeAnswer(), ...startAnswers })
    const { queryClient } = renderRoutes(routes, '/')
    const card = await screen.findByRole('region', { name: 'Push Pull Legs' })
    // Opened days ago, so stale
    queryClient.setQueryData(planKeys.detail('plan-ppl', 'en'), testPlan(), { updatedAt: 0 })

    onlineManager.setOnline(false)
    const sentBefore = fake.mock.calls.length
    await userEvent.click(within(card).getByRole('button', { name: /^Start Day/ }))

    expect(await screen.findByText('workout mode')).toBeInTheDocument()
    expect(loadActiveSession()?.day_name).toBe('Day B – Legs')
    // Not even tried: it would have waited for the network
    expect(fake.mock.calls.slice(sentBefore).map(([path]) => path)).not.toContain('/api/plans/plan-ppl')
  })

  it('reads ahead the active plan and last time\'s sets, so Start fills Last offline', async () => {
    const lastSquat = { exercise_id: 40, session_id: 'w-0', started_at: '2026-11-09T18:00:00Z', sets: [
      { id: 's-1', set_type: 'normal', weight_kg: '95.000', reps: 5, duration_seconds: null, distance_meters: null, completed_at: '2026-11-09T18:05:00Z' },
    ] }
    const fake = fakeApi({
      'GET /api/user': signedInAs(),
      'GET /api/home': homeAnswer(),
      'GET /api/plans/plan-ppl': { status: 200, body: { data: testPlan() } },
      'GET /api/sessions/last-sets': { status: 200, body: { data: [lastSquat] } },
    })
    renderRoutes(routes, '/')
    const card = await screen.findByRole('region', { name: 'Push Pull Legs' })

    // One request per day, the exercises in order
    await waitFor(() => expect(fake.mock.calls.map(([path]) => path)).toEqual(expect.arrayContaining([
      '/api/plans/plan-ppl',
      '/api/sessions/last-sets?exercises=12,30,31',
      '/api/sessions/last-sets?exercises=40',
    ])))

    onlineManager.setOnline(false)
    await userEvent.click(within(card).getByRole('button', { name: /^Start Day/ }))

    expect(await screen.findByText('workout mode')).toBeInTheDocument()
    expect(loadActiveSession()?.exercises[0]?.previous).toEqual(lastSquat.sets)
  })

  it('says at once, offline, that a plan never read cannot start', async () => {
    // Home reads the plan ahead: here that read failed
    fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/home': homeAnswer(), 'GET /api/plans/plan-ppl': 'network' })
    renderRoutes(routes, '/')
    const card = await screen.findByRole('region', { name: 'Push Pull Legs' })

    onlineManager.setOnline(false)
    await userEvent.click(within(card).getByRole('button', { name: /^Start Day/ }))

    expect(await screen.findByRole('alert')).toHaveTextContent('The plan could not be loaded.')
    expect(loadActiveSession()).toBeNull()
  })

  it('keeps showing the plan when a refresh finds no server', async () => {
    let answer: FakeAnswer = homeAnswer()
    fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/home': () => answer, ...startAnswers })
    const { queryClient } = renderRoutes(routes, '/')
    await screen.findByRole('region', { name: 'Push Pull Legs' })

    answer = { status: 502 }
    await refresh(queryClient, ['home'])

    expect(screen.getByRole('region', { name: 'Push Pull Legs' })).toBeInTheDocument()
    expect(screen.queryByText('Home could not be loaded.')).not.toBeInTheDocument()
  })

  it('offers to resume a workout in progress, and starts no other', async () => {
    const plan = testPlan()
    const session = startSession(plan, plan.days[0]!, { unit: 'kg', defaultRestSeconds: 90, lastSets: [], language: 'en', now: new Date() })
    storeActiveSession(session)
    fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/home': homeAnswer() })
    renderRoutes(routes, '/')

    expect(await screen.findByText('Workout in progress: Day A – Push')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Resume' })).toHaveAttribute('href', `/session/${session.id}`)
    expect(await screen.findByRole('button', { name: /^Start Day/ })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Start a free workout' })).toBeDisabled()
  })

  it('resumes a workout paused on screen when Resume is tapped on its banner', async () => {
    const plan = testPlan()
    const started = startSession(plan, plan.days[0]!, { unit: 'kg', defaultRestSeconds: 90, lastSets: [], language: 'en', now: new Date() })
    storeActiveSession(workoutReducer(started, { type: 'pauseWorkout', now: new Date().toISOString() }))
    fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/home': homeAnswer() })
    renderRoutes(routes, '/')

    await userEvent.click(await screen.findByRole('link', { name: 'Resume' }))

    expect(await screen.findByText('workout mode')).toBeInTheDocument()
    expect(loadActiveSession()).toMatchObject({ paused_at: null, running_since: expect.any(String) })
  })

  it('finishes a workout left open from its banner, after the same question, then opens its summary', async () => {
    const plan = testPlan()
    const session = startSession(plan, plan.days[0]!, { unit: 'kg', defaultRestSeconds: 90, lastSets: [], language: 'en', now: new Date() })
    storeActiveSession(session)
    const fake = fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/home': homeAnswer(), [`PUT /api/sessions/${session.id}`]: { status: 201, body: { data: { id: session.id } } } })
    const { router } = renderRoutes(routes, '/')

    await userEvent.click(await screen.findByRole('button', { name: 'Finish' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Finish the workout?' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Finish and save' }))

    expect(await screen.findByText('the summary')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(`/session/${session.id}/summary`)
    // Sent, no longer in progress, kept for the summary
    expect(fake.mock.calls.map(([path, init]) => `${init?.method} ${path}`)).toContain(`PUT /api/sessions/${session.id}`)
    expect(loadActiveSession()).toBeNull()
    expect(loadFinished()?.id).toBe(session.id)
  })

  it('deletes a workout left open from its banner: nothing sent, Start free again', async () => {
    const plan = testPlan()
    const session = startSession(plan, plan.days[0]!, { unit: 'kg', defaultRestSeconds: 90, lastSets: [], language: 'en', now: new Date() })
    storeActiveSession(session)
    const fake = fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/home': homeAnswer() })
    renderRoutes(routes, '/')

    // Finish's dialog, then Delete workout, then the second question
    await userEvent.click(await screen.findByRole('button', { name: 'Finish' }))
    await userEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete workout' }))
    await userEvent.click(within(screen.getByRole('alertdialog', { name: 'Delete the workout in progress?' })).getByRole('button', { name: 'Delete' }))

    // The banner gone, Start usable again; forgotten on the phone, no request
    await waitFor(() => expect(screen.queryByText('Workout in progress: Day A – Push')).not.toBeInTheDocument())
    expect(await screen.findByRole('button', { name: /^Start Day/ })).toBeEnabled()
    expect(loadActiveSession()).toBeNull()
    expect(fake.mock.calls.some(([path]) => path.startsWith('/api/sessions'))).toBe(false)
  })

  it('starts a free workout, with no plan and no exercises', async () => {
    fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/home': homeAnswer({ active_plan: null, days: [], suggested_day_id: null, last_day: null }) })
    renderRoutes(routes, '/')

    // No active plan: the empty state, and Free workout still there
    expect(await screen.findByRole('heading', { name: 'No active plan yet' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Start a free workout' }))

    expect(await screen.findByText('workout mode')).toBeInTheDocument()
    expect(loadActiveSession()).toMatchObject({ plan_id: null, day_name: null, exercises: [] })
  })

  it('marks the days trained this month, with the month\'s numbers', async () => {
    fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/home': homeAnswer({ recent_sessions: [today(), today({ id: 'w-2', sets_done: 4, duration_seconds: 1500 })] }) })
    renderRoutes(routes, '/')

    const thisMonth = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(new Date())
    const month = await screen.findByRole('region', { name: thisMonth })
    // Today: trained, a link to its workouts in history, said in words too
    const day = await within(month).findByRole('link', { name: /: 2 workouts$/ })
    expect(day).toHaveAttribute('href', expect.stringMatching(/^\/progress\/history\?from=(\d{4}-\d{2}-\d{2})&to=\1$/))
    expect(day).toHaveAttribute('aria-current', 'date')
    // Two workouts, 45 + 25 minutes
    expect(within(month).getByText('2 workouts')).toHaveTextContent('2 workouts · 1 hr 10 min')
    expect(within(month).queryByText(/No workouts yet this month/)).not.toBeInTheDocument()
  })

  it('says what happened to a workout after its summary', async () => {
    fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/home': homeAnswer() })
    const { router } = renderRoutes(routes, '/')
    await screen.findByRole('region', { name: 'Push Pull Legs' })

    await router.navigate('/', { state: { workout: 'deleted' } })

    expect(await screen.findByText('Workout deleted.')).toBeInTheDocument()
  })

  describe('a plan with a duration', () => {
    /** A plan of 4 weeks started `daysAgo` days ago, on this device's calendar. */
    function startedDaysAgo(daysAgo: number, changes: Partial<PlanSummary> = {}) {
      const start = new Date()
      start.setDate(start.getDate() - daysAgo)
      return testPlanSummary({ duration_weeks: 4, starts_on: dayKey(start), ...changes })
    }

    it('says its week, and nothing more before its last week', async () => {
      fakeApi({ 'GET /api/home': homeAnswer({ active_plan: startedDaysAgo(9) }) })
      renderRoutes(routes, '/')

      expect(await screen.findByText(/^Week 2 of 4 · started on/)).toBeInTheDocument()
      expect(screen.queryByRole('region', { name: 'The plan\'s last week' })).not.toBeInTheDocument()
    })

    it('says in its last week that it is ending, and adds weeks', async () => {
      const fake = fakeApi({
        'GET /api/home': homeAnswer({ active_plan: startedDaysAgo(25) }),
        'POST /api/plans/plan-ppl/extend': { status: 200, body: { data: testPlanSummary({ duration_weeks: 6 }) } },
      })
      renderRoutes(routes, '/')

      const notice = await screen.findByRole('region', { name: 'The plan\'s last week' })
      await userEvent.click(within(notice).getByRole('button', { name: '2 weeks' }))

      await waitFor(() => expect(sentBody(fake, '/api/plans/plan-ppl/extend')).toEqual({ weeks: 2 }))
    })

    it('says it has ended, and remembers on the server that the notice was ignored', async () => {
      const fake = fakeApi({
        'GET /api/home': homeAnswer({ active_plan: startedDaysAgo(40) }),
        'POST /api/plans/plan-ppl/dismiss-ending': { status: 200, body: { data: testPlanSummary() } },
      })
      renderRoutes(routes, '/')

      const notice = await screen.findByRole('region', { name: 'The plan has ended' })
      await userEvent.click(within(notice).getByRole('button', { name: 'Ignore' }))

      await waitFor(() => expect(fake.mock.calls.some(([path, init]) => path === '/api/plans/plan-ppl/dismiss-ending' && init?.method === 'POST')).toBe(true))
    })

    it('closes the plan, and opens the list to choose the next', async () => {
      fakeApi({
        'GET /api/home': homeAnswer({ active_plan: startedDaysAgo(40) }),
        'POST /api/plans/plan-ppl/archive': { status: 200, body: { data: testPlanSummary({ archived_at: '2026-11-27T10:00:00Z' }) } },
      })
      const { router } = renderRoutes([...routes, { path: 'plans', element: <p>the plans</p> }], '/')

      await userEvent.click(await screen.findByRole('button', { name: 'Close the plan' }))

      expect(await screen.findByText('the plans')).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/plans')
    })

    it('says nothing once ignored', async () => {
      fakeApi({ 'GET /api/home': homeAnswer({ active_plan: startedDaysAgo(40, { duration_notice_dismissed: true }) }) })
      renderRoutes(routes, '/')

      expect(await screen.findByText(/· ended on/)).toBeInTheDocument()
      expect(screen.queryByRole('region', { name: 'The plan has ended' })).not.toBeInTheDocument()
    })
  })

  it('offers to try again when Home cannot be read', async () => {
    fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/home': { status: 500, body: { message: 'Server Error' } } })
    renderRoutes(routes, '/')

    expect(await screen.findByRole('alert')).toHaveTextContent('Home could not be loaded.')
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })
})
