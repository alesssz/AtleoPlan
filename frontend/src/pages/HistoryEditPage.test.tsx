import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { SessionInput } from '@/api/sessions'
import { loadPending } from '@/components/workout/session-storage'
import { fakeApi, renderRoutes, sentBody, signedInAs } from '@/test/auth-helpers'
import { testSessionDetail, testWorkoutSession } from '@/test/session-helpers'
import { HistoryDetailPage } from './HistoryDetailPage'
import { HistoryEditPage } from './HistoryEditPage'

const routes = [
  { path: 'progress/history', element: <p>history</p> },
  { path: 'progress/history/:id', element: <HistoryDetailPage /> },
  { path: 'progress/history/:id/edit', element: <HistoryEditPage /> },
]

/** GET /api/sessions/session-1: the bench press (a warm-up, two sets of 80 × 8) and pull-ups skipped. */
const detail = { status: 200, body: { data: testSessionDetail(), meta: { last_sets: [] } } }

describe('HistoryEditPage', () => {
  it('corrects a set, removes one, adds a forgotten one, says how it felt, and saves the whole workout', async () => {
    const fake = fakeApi({
      'GET /api/user': signedInAs(),
      'GET /api/sessions/session-1': detail,
      'PUT /api/sessions/session-1': { status: 200, body: { data: testWorkoutSession() } },
    })
    const { router } = renderRoutes(routes, '/progress/history/session-1')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('link', { name: 'Edit' }))
    expect(await screen.findByRole('heading', { name: 'Edit workout' })).toBeInTheDocument()

    const bench = screen.getByRole('region', { name: 'Barbell Bench Press' })
    await user.clear(within(bench).getByLabelText('Set 2, kg'))
    await user.type(within(bench).getByLabelText('Set 2, kg'), '82.5')
    await user.click(within(bench).getByRole('button', { name: 'Remove Warm-up 1' }))
    // Skipped, then remembered
    const pullups = screen.getByRole('region', { name: 'Pullups' })
    expect(pullups).toHaveTextContent('Skipped')
    await user.click(within(pullups).getByRole('button', { name: 'Add set' }))
    await user.type(within(pullups).getByLabelText('Set 1, Reps'), '10')
    await user.click(screen.getByRole('radio', { name: '4, Good' }))
    await user.type(screen.getByLabelText('Notes'), 'Heavy day')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Workout updated.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/progress/history/session-1')
    const body = sentBody(fake, '/api/sessions/session-1') as SessionInput
    expect(body).toMatchObject({ started_at: '2026-11-09T18:00:00Z', duration_seconds: 2700, feeling: 4, notes: 'Heavy day' })
    expect(body.exercises[0]!.sets.map(set => [set.id, set.weight_kg, set.reps])).toEqual([['ls-2', 80, 8], ['ls-3', 82.5, 8]])
    expect(body.exercises[1]!.sets).toEqual([expect.objectContaining({ set_type: 'normal', reps: 10, weight_kg: null, completed_at: '2026-11-09T18:45:00Z' })])
  })

  it('keeps the changes on the phone with no network, and shows them while the server has the old workout', async () => {
    fakeApi({
      'GET /api/user': signedInAs(),
      'GET /api/sessions/session-1': detail,
      'PUT /api/sessions/session-1': 'network',
    })
    renderRoutes(routes, '/progress/history/session-1/edit')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('radio', { name: '5, Great' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText(/Changes kept on this phone/)).toBeInTheDocument()
    expect(screen.getByText('Felt: Great (5/5)')).toBeInTheDocument()
    expect(loadPending()['session-1']).toMatchObject({ feeling: 5 })

    // The server still has the old workout: a second edit starts from the phone's
    await user.click(screen.getByRole('link', { name: 'Edit' }))
    expect(await screen.findByRole('radio', { name: '5, Great' })).toHaveAttribute('aria-checked', 'true')
  })

  it('marks what cannot be saved, and sends nothing', async () => {
    const fake = fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/sessions/session-1': detail })
    renderRoutes(routes, '/progress/history/session-1/edit')
    const user = userEvent.setup()

    const reps = await screen.findByLabelText('Set 1, Reps')
    await user.clear(reps)
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText(/Some fields need fixing/)).toBeInTheDocument()
    await waitFor(() => expect(reps).toHaveAttribute('aria-invalid', 'true'))
    expect(fake.mock.calls.some(([, init]) => init?.method === 'PUT')).toBe(false)
  })
})
