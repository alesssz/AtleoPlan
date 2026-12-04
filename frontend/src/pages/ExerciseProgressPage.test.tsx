/*
 * Progress's Exercises tab, an exercise's progress and the exercise page's
 * My history, with a fake API. The chart is mocked away: jsdom draws none.
 */
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Exercise } from '@/api/exercises'
import type { Plan } from '@/api/plans'
import type { DoneExercise, ExerciseWorkout } from '@/api/progress'
import type { LoggedSet } from '@/api/sessions'
import { ExerciseHistorySection } from '@/components/progress/ExerciseHistorySection'
import { fakeApi, renderRoutes, signedInAs, testUser, type FakeAnswer } from '@/test/auth-helpers'
import { testExercise } from '@/test/exercise-helpers'
import { testPlan } from '@/test/plan-helpers'
import { choose } from '@/test/select-helpers'
import { ExerciseProgressPage } from './ExerciseProgressPage'
import { ProgressExercisesPage } from './ProgressExercisesPage'
import { ProgressLayout } from './ProgressLayout'

vi.mock('@/components/progress/ExerciseChart', () => ({ default: () => null }))

const routes = [
  {
    path: 'progress',
    element: <ProgressLayout />,
    children: [{ path: 'exercises', element: <ProgressExercisesPage /> }],
  },
  { path: 'progress/exercises/:id', element: <ExerciseProgressPage /> },
  { path: 'exercises/:id', element: <ExerciseHistorySection exercise={testExercise()} /> },
]

let nextId = 0

function workout(day: number, sets: Partial<LoggedSet>[], names: Partial<ExerciseWorkout['session']> = {}): ExerciseWorkout {
  return {
    session: { id: `w-${day}`, started_at: new Date(2026, 10, day, 18).toISOString(), plan_name: null, day_name: null, ...names },
    sets: sets.map(values => ({ id: `s-${nextId++}`, set_type: 'normal', weight_kg: null, reps: null, duration_seconds: null, distance_meters: null, completed_at: '2026-11-01T18:00:00Z', ...values })),
  }
}

const bench = [
  workout(25, [{ set_type: 'warm_up', weight_kg: '40.000', reps: 10 }, { weight_kg: '82.500', reps: 8 }, { weight_kg: '100.000', reps: 2 }], { plan_name: 'Push Pull Legs', day_name: 'Day A' }),
  workout(20, [{ weight_kg: '80.000', reps: 8 }]),
]

function answers(extra: Record<string, FakeAnswer> = {}): Record<string, FakeAnswer> {
  return {
    'GET /api/user': signedInAs(),
    'GET /api/exercises/12': { status: 200, body: { data: testExercise() } },
    'GET /api/exercises/12/sets': { status: 200, body: { data: bench } },
    ...extra,
  }
}

/** One exercise of GET /api/progress/exercises. */
function done(exercise: Exercise, workouts: number, recent: ExerciseWorkout[], lastDay = 25): DoneExercise {
  return { exercise, last_done_at: new Date(2026, 10, lastDay, 18).toISOString(), workouts, recent }
}

const squat = testExercise({ id: 40, name: 'Barbell Squat', photos: [], muscles: [{ id: 9, slug: 'quadriceps', name: 'Quadriceps', role: 'primary' }] })
const curl = testExercise({ id: 50, name: 'Barbell Curl', aliases: ['Biceps curl'], photos: [], muscles: [{ id: 2, slug: 'biceps', name: 'Biceps', role: 'primary' }] })
const doneExercises = [
  done(testExercise(), 2, bench),
  done(squat, 5, [workout(22, [{ weight_kg: '100.000', reps: 5 }])], 22),
  done(curl, 1, [workout(10, [{ weight_kg: '30.000', reps: 10 }])], 10),
]

function tabAnswers(activePlan: Plan | null, entries: DoneExercise[] = doneExercises): Record<string, FakeAnswer> {
  return {
    'GET /api/user': signedInAs(),
    'GET /api/progress/exercises': { status: 200, body: { data: entries } },
    'GET /api/home': { status: 200, body: { data: { active_plan: activePlan, days: [], suggested_day_id: null, last_day: null, open_session: null, recent_sessions: [] } } },
    ...(activePlan ? { [`GET /api/plans/${activePlan.id}`]: { status: 200, body: { data: activePlan } } } : {}),
  }
}

/** The names of the exercises listed, in order. */
function listed(): string[] {
  return screen.getAllByRole('link').filter(link => link.getAttribute('href')?.startsWith('/progress/exercises/')).map(link => link.querySelector('.font-semibold')?.textContent ?? '')
}

describe('the Exercises tab', () => {
  it('opens on the active plan\'s exercises, day by day, each with how its last workout went', async () => {
    fakeApi(tabAnswers(testPlan()))
    renderRoutes(routes, '/progress/exercises')

    expect(await screen.findByText('Push Pull Legs · active plan')).toBeInTheDocument()
    const push = screen.getByRole('region', { name: 'Day A – Push' })
    // Bench press better than before; rows and pull-ups never done, so no link
    expect(within(push).getByRole('link', { name: /Barbell Bench Press/ })).toHaveAttribute('href', '/progress/exercises/12')
    expect(within(push).getByRole('link', { name: /Barbell Bench Press/ })).toHaveTextContent('Better')
    expect(within(push).getAllByRole('link')).toHaveLength(1)
    expect(within(push).getByText('Bent Over Barbell Row').nextElementSibling).toHaveTextContent('Not yet')
    expect(within(screen.getByRole('region', { name: 'Day B – Legs' })).getByRole('link', { name: /Barbell Squat/ })).toHaveTextContent('First time')
    // The curl is not in the plan
    expect(screen.queryByText('Barbell Curl')).not.toBeInTheDocument()
  })

  it('opens every exercise done behind the plan, and back', async () => {
    fakeApi(tabAnswers(testPlan()))
    const { router } = renderRoutes(routes, '/progress/exercises')

    await userEvent.click(await screen.findByRole('button', { name: /Other exercises done/ }))

    await waitFor(() => expect(router.state.location.search).toBe('?view=all'))
    expect(listed()).toEqual(['Barbell Squat', 'Barbell Bench Press', 'Barbell Curl'])
    await userEvent.click(screen.getByRole('button', { name: 'Push Pull Legs' }))
    expect(await screen.findByRole('region', { name: 'Day A – Push' })).toBeInTheDocument()
  })

  it('lists every exercise done without an active plan, ordered and filtered, the choices in the address', async () => {
    fakeApi(tabAnswers(null))
    const { router } = renderRoutes(routes, '/progress/exercises')

    // The most workouts first, each with how many and when
    await screen.findByRole('group', { name: 'Order' })
    expect(listed()).toEqual(['Barbell Squat', 'Barbell Bench Press', 'Barbell Curl'])
    expect(screen.getByRole('link', { name: /Barbell Bench Press/ })).toHaveTextContent('2 workouts · Nov 25, 2026')

    await userEvent.click(screen.getByRole('button', { name: 'A–Z' }))
    expect(listed()).toEqual(['Barbell Bench Press', 'Barbell Curl', 'Barbell Squat'])
    await userEvent.click(screen.getByRole('button', { name: 'Latest' }))
    expect(listed()).toEqual(['Barbell Bench Press', 'Barbell Squat', 'Barbell Curl'])

    await choose(userEvent, screen.getByRole('combobox', { name: 'Main muscle' }), 'Biceps (1)')
    expect(listed()).toEqual(['Barbell Curl'])
    expect(router.state.location.search).toBe('?order=recent&muscle=biceps')
  })

  it('searches every exercise done, by name or alias, whatever the view', async () => {
    fakeApi(tabAnswers(testPlan()))
    renderRoutes(routes, '/progress/exercises')

    await userEvent.type(await screen.findByRole('searchbox'), 'BÍCEPS')

    expect(listed()).toEqual(['Barbell Curl'])
    expect(screen.queryByRole('group', { name: 'Order' })).not.toBeInTheDocument()
  })

  it('shows 15 at a time', async () => {
    const many = Array.from({ length: 17 }, (_, index) => done(testExercise({ id: 100 + index, name: `Exercise ${String(index).padStart(2, '0')}`, photos: [] }), 1, [], 1 + index))
    fakeApi(tabAnswers(null, many))
    renderRoutes(routes, '/progress/exercises')

    await screen.findByRole('group', { name: 'Order' })
    expect(listed()).toHaveLength(15)
    await userEvent.click(screen.getByRole('button', { name: 'Show 2 more' }))
    expect(listed()).toHaveLength(17)
  })
})

describe('ExerciseProgressPage', () => {
  it('shows the best set, the most reps at each weight and the workouts, each against the one before, for three months', async () => {
    const fake = fakeApi(answers())
    renderRoutes(routes, '/progress/exercises/12')

    expect(await screen.findByRole('heading', { name: 'Barbell Bench Press' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: '3 months' })).toHaveAttribute('aria-selected', 'true')

    const best = await screen.findByRole('region', { name: 'Best set of the period' })
    expect(best).toHaveTextContent('100×2')
    // An estimate, whole: 100 × (1 + 2/30) = 106.67
    expect(best).toHaveTextContent('Estimated one-rep max ~107 kg')
    // Beside the best's estimate and the chart's title, which keeps its name
    expect(within(best).getByRole('button', { name: 'What is the estimated one-rep max?' })).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Estimated one-rep max' })).getByRole('button', { name: 'What is the estimated one-rep max?' })).toBeInTheDocument()

    const table = within(screen.getByRole('region', { name: 'Most reps at each weight' })).getByRole('table')
    expect(within(table).getAllByRole('row').slice(1).map(row => row.textContent)).toEqual(['100 kg2Nov 25, 2026', '82.5 kg8Nov 25, 2026', '80 kg8Nov 20, 2026'])

    const list = within(screen.getByRole('region', { name: '2 workouts' })).getAllByRole('link')
    expect(list.map(row => row.getAttribute('href'))).toEqual(['/progress/history/w-25', '/progress/history/w-20'])
    expect(list[0]).toHaveTextContent('Better')
    expect(list[0]).toHaveTextContent('Push Pull Legs · Day A')
    // Warm-ups left out of the volume: 82.5 × 8 + 100 × 2
    expect(list[0]).toHaveTextContent('volume 860 kg')
    expect(list[1]).toHaveTextContent('First time')

    const path = fake.mock.calls.map(([called]) => called).find(called => called.startsWith('/api/exercises/12/sets'))
    expect(path).toMatch(/^\/api\/exercises\/12\/sets\?from=/)
  })

  it('asks for every workout with All, keeping the period in the address', async () => {
    const fake = fakeApi(answers())
    const { router } = renderRoutes(routes, '/progress/exercises/12')

    await userEvent.click(await screen.findByRole('tab', { name: 'All' }))

    await waitFor(() => expect(router.state.location.search).toBe('?period=all'))
    await waitFor(() => expect(fake.mock.calls.map(([called]) => called)).toContain('/api/exercises/12/sets'))
  })

  it('draws reps done for time apart from the plain ones', async () => {
    fakeApi(answers({
      'GET /api/exercises/12': { status: 200, body: { data: testExercise({ logging_type: 'reps' }) } },
      'GET /api/exercises/12/sets': { status: 200, body: { data: [workout(25, [{ reps: 50, duration_seconds: 140 }]), workout(20, [{ reps: 12 }])] } },
    }))
    renderRoutes(routes, '/progress/exercises/12')

    const kinds = await screen.findByRole('tablist', { name: 'How it was done' })
    expect(await screen.findByRole('region', { name: 'Best set of the period' })).toHaveTextContent('12')

    await userEvent.click(within(kinds).getByRole('tab', { name: 'For time' }))
    expect(screen.getByRole('region', { name: 'Best set of the period' })).toHaveTextContent('50')
  })

  it('writes weights in pounds for a user who chose them', async () => {
    fakeApi(answers({ 'GET /api/user': signedInAs({ ...testUser, weight_unit: 'lb' }) }))
    renderRoutes(routes, '/progress/exercises/12')

    expect(await screen.findByRole('region', { name: 'Best set of the period' })).toHaveTextContent('220.46×2')
  })
})

describe('My history on the exercise\'s page', () => {
  it('shows the best set ever and the latest workouts, with the way to its whole progress', async () => {
    const fake = fakeApi(answers())
    renderRoutes(routes, '/exercises/12')

    const section = await screen.findByRole('region', { name: 'My history' })
    expect(await within(section).findByText('100×2', { selector: '.font-heading' })).toBeInTheDocument()
    expect(within(section).getByRole('link', { name: 'Its progress, 2 workouts' })).toHaveAttribute('href', '/progress/exercises/12')
    // Every workout, not a period
    expect(fake.mock.calls.map(([called]) => called)).toContain('/api/exercises/12/sets')
  })

  it('says so before the first workout with it', async () => {
    fakeApi(answers({ 'GET /api/exercises/12/sets': { status: 200, body: { data: [] } } }))
    renderRoutes(routes, '/exercises/12')

    expect(await screen.findByText(/You haven't done it yet/)).toBeInTheDocument()
  })
})
