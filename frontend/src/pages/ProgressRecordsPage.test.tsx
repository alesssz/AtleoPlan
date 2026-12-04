/*
 * Progress's Records tab and the recent records shown on the Overview and
 * Home, with a fake API.
 */
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { PersonalRecord, Records } from '@/api/progress'
import { RecentRecords } from '@/components/progress/RecentRecords'
import { fakeApi, renderRoutes, signedInAs, testUser, type FakeAnswer } from '@/test/auth-helpers'
import { testExercise } from '@/test/exercise-helpers'
import { ProgressLayout } from './ProgressLayout'
import { ProgressRecordsPage } from './ProgressRecordsPage'

const routes = [
  { path: 'progress', element: <ProgressLayout />, children: [{ path: 'records', element: <ProgressRecordsPage /> }] },
  { path: 'home', element: <RecentRecords /> },
]

function record(kind: PersonalRecord['kind'], set: Partial<PersonalRecord['set']>, day: number, session = `w-${day}`): PersonalRecord {
  return { kind, set: { weight_kg: null, reps: null, duration_seconds: null, distance_meters: null, ...set }, session: { id: session, started_at: new Date(2026, 10, day, 18).toISOString() } }
}

const bench = testExercise()
const pullups = testExercise({ id: 31, name: 'Pullups', aliases: ['Chin-ups'], logging_type: 'reps', photos: [] })
const plank = testExercise({ id: 50, name: 'Plank', logging_type: 'time', photos: [] })

const records: Records = {
  exercises: [
    { exercise: bench, records: [record('e1rm', { weight_kg: '82.500', reps: 8 }, 25), record('heaviest', { weight_kg: '90.000', reps: 3 }, 20)] },
    { exercise: pullups, records: [record('most_reps', { reps: 12 }, 18), record('heaviest', { weight_kg: '10.000', reps: 4 }, 22)] },
    { exercise: plank, records: [record('longest', { duration_seconds: 90 }, 15)] },
  ],
  recent: [
    { exercise: bench, ...record('e1rm', { weight_kg: '82.500', reps: 8 }, 25) },
    { exercise: pullups, ...record('heaviest', { weight_kg: '10.000', reps: 4 }, 22) },
    { exercise: bench, ...record('heaviest', { weight_kg: '90.000', reps: 3 }, 20) },
    { exercise: pullups, ...record('most_reps', { reps: 12 }, 18) },
  ],
}

function answers(body: Records = records, user = testUser): Record<string, FakeAnswer> {
  return { 'GET /api/user': signedInAs(user), 'GET /api/progress/records': { status: 200, body: { data: body } } }
}

/** An exercise's link on its card, not in the recent records above. */
async function exerciseLink(name: string): Promise<HTMLElement> {
  const links = await screen.findAllByRole('link', { name })
  return links.find(link => link.getAttribute('href')?.startsWith('/progress/exercises/'))!
}

/** One exercise's card: its records as "name value detail". */
async function card(name: string): Promise<string[]> {
  const item = (await exerciseLink(name)).closest('li')!
  return within(item).getAllByRole('term').map(term => `${term.textContent} ${term.nextElementSibling?.textContent ?? ''}`)
}

describe('the Records tab', () => {
  it('shows each exercise\'s records, named for how it is logged, each opening its workout', async () => {
    fakeApi(answers())
    renderRoutes(routes, '/progress/records')

    expect(await exerciseLink('Barbell Bench Press')).toHaveAttribute('href', '/progress/exercises/12')
    expect(screen.getByRole('tab', { name: 'Records' })).toHaveAttribute('aria-selected', 'true')
    // An estimate, whole: 82.5 × (1 + 8/30) = 104.5
    expect(await card('Barbell Bench Press')).toEqual(['Estimated one-rep max ~105 kg82.5×8 · Nov 25, 2026', 'Heaviest weight 90 kg90×3 · Nov 20, 2026'])
    expect(await card('Pullups')).toEqual(['Most reps 12 repsNov 18, 2026', 'Heaviest added weight +10 kg+10×4 · Nov 22, 2026'])
    expect(await card('Plank')).toEqual(['Longest hold 1:30Nov 15, 2026'])
    expect(screen.getByRole('link', { name: '82.5×8 · Nov 25, 2026' })).toHaveAttribute('href', '/progress/history/w-25')
  })

  it('says what the estimated one-rep max is, beside it alone, a tap away', async () => {
    const user = userEvent.setup()
    fakeApi(answers())
    renderRoutes(routes, '/progress/records')

    // On the bench press's card alone, and its recent record
    const item = (await exerciseLink('Barbell Bench Press')).closest('li')!
    const info = within(item).getByRole('button', { name: 'What is the estimated one-rep max?' })
    expect(screen.getAllByRole('button', { name: 'What is the estimated one-rep max?' })).toHaveLength(2)
    await user.click(info)
    expect(await screen.findByRole('dialog')).toHaveTextContent('If you do 100 kg × 8, you could do about 127 kg × 1 as your max.')
  })

  it('searches by name or alias', async () => {
    fakeApi(answers())
    renderRoutes(routes, '/progress/records')

    await userEvent.type(await screen.findByRole('searchbox'), 'chin')

    expect(screen.getByRole('link', { name: 'Pullups' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Barbell Bench Press' })).not.toBeInTheDocument()
  })

  it('says how to get the first record', async () => {
    fakeApi(answers({ exercises: [], recent: [] }))
    renderRoutes(routes, '/progress/records')

    expect(await screen.findByRole('heading', { name: 'No records yet' })).toBeInTheDocument()
  })

  it('writes weights in pounds for a user who chose them', async () => {
    fakeApi(answers(records, { ...testUser, weight_unit: 'lb' }))
    renderRoutes(routes, '/progress/records')

    expect((await card('Barbell Bench Press'))[1]).toContain('Heaviest weight 198.42 lb')
  })
})

describe('RecentRecords', () => {
  it('shows the last three broken, each opening its workout', async () => {
    fakeApi(answers())
    renderRoutes(routes, '/home')

    const section = await screen.findByRole('region', { name: 'Recent records' })
    const links = within(section).getAllByRole('link')
    expect(links.map(link => link.getAttribute('href'))).toEqual(['/progress/history/w-25', '/progress/history/w-22', '/progress/history/w-20'])
    const rows = within(section).getAllByRole('listitem')
    expect(rows[0]).toHaveTextContent('Barbell Bench PressEstimated one-rep max · ~105 kgNov 25')
    expect(rows[1]).toHaveTextContent('Heaviest added weight · +10 kg')
    // The ⓘ beside the estimate, outside the link
    expect(within(rows[0]!).getByRole('button', { name: 'What is the estimated one-rep max?' })).toBeInTheDocument()
    expect(within(rows[1]!).queryByRole('button')).not.toBeInTheDocument()
  })

  it('shows nothing before the first record', async () => {
    const fake = fakeApi(answers({ exercises: [], recent: [] }))
    const { container } = renderRoutes(routes, '/home')

    await waitFor(() => expect(fake.mock.calls.map(([path]) => path)).toContain('/api/progress/records'))
    await waitFor(() => expect(container).toBeEmptyDOMElement())
  })
})
