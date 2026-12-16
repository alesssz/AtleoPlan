import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { PlanInput } from '@/api/plans'
import { fakeApi, ok, renderRoutes, sentBody, signedInAs, testUser } from '@/test/auth-helpers'
import { choose, optionsOf } from '@/test/select-helpers'
import { exercisePage, fixedLists, testExercise } from '@/test/exercise-helpers'
import { testPlan, testPlanItem, testPlanSet } from '@/test/plan-helpers'
import { PlanDetailPage } from './PlanDetailPage'
import { PlanEditorPage } from './PlanEditorPage'

/** The editor's two routes, and a stand-in for the plan's page. */
const routes = [
  { path: 'plans', element: <p>the list</p> },
  { path: 'plans/new', element: <PlanEditorPage /> },
  { path: 'plans/:id', element: <p>the plan page</p> },
  { path: 'plans/:id/edit', element: <PlanEditorPage /> },
]

/** The library's answer: the bench press and a squat. */
const library = exercisePage([testExercise(), testExercise({ id: 40, name: 'Barbell Squat', photos: [] })])

/** The answer of GET /api/plans/plan-ppl: the test plan. */
const savedPlan = ok(testPlan())

/** The answer of PUT /api/plans/plan-ppl: saved, changed nowhere else. */
const savedAgain = { status: 200, body: { data: testPlan(), meta: { changed_elsewhere: false } } }

describe('PlanEditorPage', () => {
  it('creates a plan from exercises chosen in the library, then opens it', async () => {
    const fake = fakeApi({
      // A user who wants the RPE field (Profile)
      'GET /api/user': signedInAs({ ...testUser, show_rpe: true }),
      'GET /api/exercises': library,
      'POST /api/plans': { status: 201, body: { data: testPlan({ id: 'plan-new' }) } },
    })
    // The list first, then the editor, as a person gets there: the history
    // then has an entry before the editor, for Back at the end
    const { router } = renderRoutes(routes, '/plans')
    await act(() => router.navigate('/plans/new'))
    const user = userEvent.setup()

    // The first step: a name, then on to the exercises
    await user.type(await screen.findByLabelText('Name'), 'My plan')
    await user.click(screen.getByRole('tab', { name: 'Exercises' }))
    expect(screen.getByRole('tab', { name: 'Day A' })).toHaveAttribute('aria-selected', 'true')
    expect(router.state.location.search).toBe('?day=1')

    // The library's select mode: tick two exercises, then Add (2)
    await user.click(screen.getByRole('button', { name: 'Add exercises' }))
    const dialog = await screen.findByRole('dialog', { name: 'Add exercises' })
    await user.click(await within(dialog).findByRole('checkbox', { name: 'Choose Barbell Bench Press' }))
    await user.click(within(dialog).getByRole('checkbox', { name: 'Choose Barbell Squat' }))
    await user.click(within(dialog).getByRole('button', { name: 'Add (2)' }))

    // Open the bench press: its row's button starts with its name
    await user.click(screen.getByRole('button', { name: /^Barbell Bench Press/ }))
    // Set 1 becomes a warm-up at 40 kg, picked from the list the set's
    // number opens; set 2 asks for 82,5 kg at RPE 8
    await user.click(screen.getByRole('combobox', { name: 'Set 1, normal: change the type' }))
    await user.click(await screen.findByRole('option', { name: /^Warm-up/ }))
    expect(screen.getByRole('combobox', { name: 'Set 1, warm-up: change the type' })).toHaveTextContent('W')
    await user.type(screen.getByLabelText('Set 1, Weight (kg)'), '40')
    await user.type(screen.getByLabelText('Set 2, Weight (kg)'), '82,5')
    await user.type(screen.getByLabelText('Set 2, RPE'), '8')
    await user.click(screen.getByRole('button', { name: 'Create plan' }))

    expect(await screen.findByText('the plan page')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/plans/plan-new')
    const body = sentBody(fake, '/api/plans') as PlanInput
    expect(body).not.toHaveProperty('version')
    expect(body.name).toBe('My plan')
    expect(body.days.map(day => day.name)).toEqual(['Day A'])
    expect(body.days[0]?.items.map(item => item.exercise_id)).toEqual([12, 40])
    expect(body.days[0]?.items[0]?.sets.slice(0, 2)).toEqual([
      { set_type: 'warm_up', target_reps_min: 8, target_reps_max: 10, target_weight_kg: 40, target_rpe: null, target_duration_seconds: null, target_distance_meters: null },
      { set_type: 'normal', target_reps_min: 8, target_reps_max: 10, target_weight_kg: 82.5, target_rpe: 8, target_duration_seconds: null, target_distance_meters: null },
    ])
    // Saved: the draft is no longer kept
    expect(localStorage.getItem('atleoplan.planDraft.new.1')).toBeNull()

    // Back from the plan's page goes to the list: the editor's two entries
    // (the details, the exercises) are gone from the history
    await act(() => router.navigate(-1))
    expect(router.state.location.pathname).toBe('/plans')
  })

  it('shows the library beside the day on a wide screen, each tap adding one exercise', async () => {
    // jsdom lays nothing out: every element is measured as wide as a laptop's page
    const measure = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 1000, 600))
    fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/exercises': library })
    renderRoutes(routes, '/plans/new?day=1')
    const user = userEvent.setup()

    const column = await screen.findByRole('region', { name: 'Library' })
    expect(column).toHaveTextContent('Tap an exercise to add it to Day A.')
    // No window to open: Add is the column
    expect(screen.queryByRole('button', { name: 'Add exercises' })).not.toBeInTheDocument()

    await user.click(await within(column).findByRole('button', { name: 'Add Barbell Squat to Day A' }))
    await user.click(within(column).getByRole('button', { name: 'Add Barbell Bench Press to Day A' }))
    // Added in the order tapped, and marked as in the day
    expect(screen.getAllByRole('button', { name: /^Barbell (Squat|Bench Press)/ }).map(button => button.textContent)).toEqual([
      expect.stringMatching(/^Barbell Squat/),
      expect.stringMatching(/^Barbell Bench Press/),
    ])
    expect(within(column).getByRole('button', { name: 'Add Barbell Squat to Day A again, already in it' })).toBeInTheDocument()
    expect(column).toHaveTextContent('Barbell Bench Press added to Day A')
    measure.mockRestore()
  })

  it('hides the RPE field unless wanted, or already filled in', async () => {
    // The bench press with an RPE on its first set, the squat with none
    const plan = testPlan()
    const [dayA] = plan.days
    const withRpe = testPlan({
      days: [{ ...dayA!, items: [
        testPlanItem({ sets: [testPlanSet({ target_rpe: '8.0' }), testPlanSet()] }),
        testPlanItem({ id: 'item-squat', exercise_id: 40, exercise: testExercise({ id: 40, name: 'Barbell Squat', photos: [] }) }),
      ] }],
    })
    fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/plans/plan-ppl': ok(withRpe) })
    renderRoutes(routes, '/plans/plan-ppl/edit')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('tab', { name: 'Exercises' }))
    await user.click(screen.getByRole('button', { name: /^Barbell Bench Press/ }))
    await user.click(screen.getByRole('button', { name: /^Barbell Squat/ }))

    // The bench press shows its RPE, and keeps the field once emptied;
    // the squat, with none and the preference off, has no RPE field
    expect(screen.getByLabelText('Set 1, RPE')).toHaveValue('8')
    await user.clear(screen.getByLabelText('Set 1, RPE'))
    expect(screen.getByLabelText('Set 1, RPE')).toHaveValue('')
    expect(screen.getAllByLabelText(/^Set 1, Reps/)).toHaveLength(2)
    expect(screen.getAllByLabelText('Set 1, RPE')).toHaveLength(1)
  })

  it('marks an exercise counted in reps as done as fast as possible', async () => {
    const fake = fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/plans/plan-ppl': savedPlan, 'PUT /api/plans/plan-ppl': savedAgain })
    renderRoutes(routes, '/plans/plan-ppl/edit')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('tab', { name: 'Exercises' }))
    await user.click(screen.getByRole('button', { name: /^Pullups/ }))
    // The switch, off; on with a tap, and said in the exercise's line
    const race = screen.getByRole('switch', { name: 'As fast as possible' })
    expect(race).toHaveAttribute('aria-checked', 'false')
    await user.click(race)
    expect(race).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('button', { name: /^Pullups/ })).toHaveTextContent('as fast as possible')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await screen.findByText('the plan page')
    const body = sentBody(fake, '/api/plans/plan-ppl') as PlanInput
    expect(body.days[0]?.items.map(item => item.for_time)).toEqual([false, false, true])
  })

  it('creates an exercise from the picker\'s search, and puts it in the day', async () => {
    const fake = fakeApi({
      ...fixedLists,
      'GET /api/user': signedInAs(),
      // The search finds nothing
      'GET /api/exercises': exercisePage([]),
      'POST /api/exercises': { status: 201, body: { data: testExercise({ id: 77, name: 'Frog stand', logging_type: 'time', photos: [], is_mine: true }) } },
      'POST /api/plans': { status: 201, body: { data: testPlan({ id: 'plan-new' }) } },
    })
    renderRoutes(routes, '/plans/new')
    const user = userEvent.setup()

    await user.type(await screen.findByLabelText('Name'), 'Calisthenics')
    await user.click(screen.getByRole('tab', { name: 'Exercises' }))
    await user.click(screen.getByRole('button', { name: 'Add exercises' }))
    const dialog = await screen.findByRole('dialog', { name: 'Add exercises' })
    await user.type(within(dialog).getByRole('searchbox', { name: 'Search exercises' }), 'frog stand')

    // Nothing found: the form, inside the window, with the search as the name
    await user.click(await within(dialog).findByRole('button', { name: 'Create «frog stand»' }))
    expect(within(dialog).getByLabelText('Name')).toHaveValue('frog stand')
    await choose(user, within(dialog).getByLabelText('Logged as'), 'Time')
    await user.click(within(dialog).getByRole('button', { name: 'Create exercise' }))

    // The window closes, and the new exercise is in Day A
    expect(await screen.findByRole('button', { name: /^Frog stand/ })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    const created = sentBody(fake, '/api/exercises') as { name: string, logging_type: string }
    expect(created.name).toBe('frog stand')
    expect(created.logging_type).toBe('time')

    await user.click(screen.getByRole('button', { name: 'Create plan' }))
    await screen.findByText('the plan page')
    const body = sentBody(fake, '/api/plans') as PlanInput
    expect(body.days[0]?.items.map(item => item.exercise_id)).toEqual([77])
  })

  it('says what is wrong before sending anything, in the first step', async () => {
    const fake = fakeApi({ 'GET /api/user': signedInAs() })
    const { router } = renderRoutes(routes, '/plans/new')
    const user = userEvent.setup()

    // Saving from the exercises, with no name: the first step comes back,
    // since the name is there
    await user.click(await screen.findByRole('tab', { name: 'Exercises' }))
    await user.click(screen.getByRole('button', { name: 'Create plan' }))

    expect(await screen.findByText('Write a name.')).toBeInTheDocument()
    expect(router.state.location.search).toBe('')
    expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', 'true')
    // Said at the top, and by a red dot on the step that holds the error
    expect(screen.getAllByText('Some fields need fixing: they are marked in red.')).toHaveLength(2)
    expect(screen.getByRole('tab', { name: /^Plan details/ })).toHaveTextContent('Some fields need fixing')
    expect(fake.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false)
  })

  it('shows the server\'s message under its field', async () => {
    fakeApi({
      'GET /api/user': signedInAs(),
      'GET /api/plans/plan-ppl': savedPlan,
      'PUT /api/plans/plan-ppl': { status: 422, body: { message: 'Invalid.', errors: { 'days.0.items.0.sets.2.target_reps_max': ['The maximum reps field must be greater than or equal to 8.'] } } },
    })
    const { router } = renderRoutes(routes, '/plans/plan-ppl/edit')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Save' }))

    // The error is in Day A's exercises: the editor opens its tab, which
    // carries a red dot, named for screen readers
    const tab = await screen.findByRole('tab', { name: /^Day A – Push/ })
    expect(tab).toHaveAttribute('aria-selected', 'true')
    expect(within(tab).getByText('Some fields need fixing: they are marked in red.')).toBeInTheDocument()
    expect(router.state.location.search).toBe('?day=1')
    // The bench press, the first exercise, is outlined; open it to read the message
    await user.click(screen.getByRole('button', { name: /^Barbell Bench Press/ }))
    expect(screen.getByText('The maximum reps field must be greater than or equal to 8.')).toBeInTheDocument()
    expect(screen.getByLabelText('Set 3, Reps')).toHaveAttribute('aria-invalid', 'true')
  })

  it('keeps an error on its exercise when the one before it is removed, and drops it once fixed', async () => {
    fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/plans/plan-ppl': savedPlan })
    renderRoutes(routes, '/plans/plan-ppl/edit')
    const user = userEvent.setup()

    // The row, Day A's second exercise, with a rest over an hour
    await user.click(await screen.findByRole('tab', { name: 'Exercises' }))
    await user.click(screen.getByRole('button', { name: /^Bent Over Barbell Row/ }))
    await user.type(screen.getByLabelText('Rest (seconds)'), '{Control>}a{/Control}5000')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    const tab = await screen.findByRole('tab', { name: /^Day A – Push/ })
    expect(within(tab).getByText('Some fields need fixing: they are marked in red.')).toBeInTheDocument()

    // The bench press goes: the row is now the first exercise, still wrong,
    // and the pull-ups, now second, are not
    const bench = screen.getByRole('button', { name: /^Barbell Bench Press/ })
    await user.click(bench)
    await user.click(within(bench.closest('li')!).getByRole('button', { name: 'Remove exercise' }))
    const rest = () => within(screen.getByRole('button', { name: /^Bent Over Barbell Row/ }).closest('li')!).getByLabelText('Rest (seconds)')
    expect(rest()).toHaveAttribute('aria-invalid', 'true')
    await user.click(screen.getByRole('button', { name: /^Pullups/ }))
    expect(within(screen.getByRole('button', { name: /^Pullups/ }).closest('li')!).getByLabelText('Rest (seconds)')).not.toHaveAttribute('aria-invalid', 'true')

    await user.type(rest(), '{Control>}a{/Control}120')
    expect(rest()).not.toHaveAttribute('aria-invalid', 'true')
    expect(within(tab).queryByText('Some fields need fixing: they are marked in red.')).not.toBeInTheDocument()
    expect(screen.queryByText('Some fields need fixing: they are marked in red.')).not.toBeInTheDocument()
  })

  it('forgets the server\'s errors once the plan changes, since they name places by position', async () => {
    fakeApi({
      'GET /api/user': signedInAs(),
      'GET /api/plans/plan-ppl': savedPlan,
      'PUT /api/plans/plan-ppl': { status: 422, body: { message: 'Invalid.', errors: { 'days.0.items.0.sets.2.target_reps_max': ['The maximum reps field must be greater than or equal to 8.'] } } },
    })
    renderRoutes(routes, '/plans/plan-ppl/edit')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Save' }))
    const tab = await screen.findByRole('tab', { name: /^Day A – Push/ })
    expect(within(tab).getByText('Some fields need fixing: they are marked in red.')).toBeInTheDocument()

    // The bench press, which the error was about, goes: the row now first is not marked
    await user.click(screen.getByRole('button', { name: /^Barbell Bench Press/ }))
    await user.click(screen.getByRole('button', { name: 'Remove exercise' }))

    expect(within(tab).queryByText('Some fields need fixing: they are marked in red.')).not.toBeInTheDocument()
  })

  it('asks to wait when saving too often, and keeps the changes', async () => {
    fakeApi({
      'GET /api/user': signedInAs(),
      'GET /api/plans/plan-ppl': savedPlan,
      'PUT /api/plans/plan-ppl': { status: 429, body: { message: 'Too Many Attempts.' } },
    })
    renderRoutes(routes, '/plans/plan-ppl/edit')
    const user = userEvent.setup()

    await user.clear(await screen.findByLabelText('Name'))
    await user.type(screen.getByLabelText('Name'), 'PPL v2')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Too many attempts. Wait a minute and try again.')).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveValue('PPL v2')
  })

  it('saves a duration and a first day, both optional', async () => {
    const fake = fakeApi({
      'GET /api/user': signedInAs(),
      'GET /api/plans/plan-ppl': savedPlan,
      'PUT /api/plans/plan-ppl': savedAgain,
    })
    renderRoutes(routes, '/plans/plan-ppl/edit')
    const user = userEvent.setup()

    const length = await screen.findByRole('group', { name: 'How long' })
    expect(within(length).getByRole('button', { name: 'No set duration' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(within(length).getByRole('button', { name: '2 months' }))
    // A date field takes its value whole, as a phone's picker gives it
    const first = screen.getByLabelText('First day')
    await user.clear(first)
    await user.type(first, '2026-12-07')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await screen.findByText('the plan page')
    expect(sentBody(fake, '/api/plans/plan-ppl')).toMatchObject({ duration_weeks: 8, starts_on: '2026-12-07' })
  })

  it('takes any other number of weeks, typed', async () => {
    const fake = fakeApi({
      'GET /api/user': signedInAs(),
      'GET /api/plans/plan-ppl': savedPlan,
      'PUT /api/plans/plan-ppl': savedAgain,
    })
    renderRoutes(routes, '/plans/plan-ppl/edit')
    const user = userEvent.setup()

    await user.click(within(await screen.findByRole('group', { name: 'How long' })).getByRole('button', { name: 'Other' }))
    await user.type(screen.getByLabelText('Weeks, 1 to 52'), '6')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await screen.findByText('the plan page')
    expect(sentBody(fake, '/api/plans/plan-ppl')).toMatchObject({ duration_weeks: 6 })
  })

  it('opens a plan saved with a duration the chips do not offer on Other, with its weeks', async () => {
    fakeApi({
      'GET /api/user': signedInAs(),
      'GET /api/plans/plan-ppl': ok(testPlan({ duration_weeks: 6 })),
    })
    renderRoutes(routes, '/plans/plan-ppl/edit')

    expect(within(await screen.findByRole('group', { name: 'How long' })).getByRole('button', { name: 'Other' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText('Weeks, 1 to 52')).toHaveValue(6)
  })

  it('puts a long plan\'s days in a menu in the exercises step, marking a day that needs fixing', async () => {
    const base = testPlan()
    const days = Array.from({ length: 8 }, (_, index) => ({ id: `day-${index + 1}`, name: `Day ${index + 1}`, items: base.days[0]?.items ?? [] }))
    fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/plans/plan-ppl': ok({ ...base, days }) })
    const { router } = renderRoutes(routes, '/plans/plan-ppl/edit')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('tab', { name: 'Exercises' }))
    const menu = screen.getByRole('combobox', { name: 'Days' })
    expect(menu).toHaveTextContent('Day 1')
    expect(screen.getByRole('group', { name: 'Day 1' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add exercises' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Previous day' }))
    expect(menu).toHaveTextContent('Day 8')
    expect(router.state.location.search).toBe('?day=8')
    expect(screen.getByRole('group', { name: 'Day 8' })).toBeInTheDocument()

    // A rest the server would refuse: the day says so in the menu
    await user.click(within(screen.getByRole('group', { name: 'Day 8' })).getByRole('button', { name: /^Barbell Bench Press/ }))
    await user.type(screen.getByLabelText('Rest (seconds)'), '{Control>}a{/Control}99999')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(menu).toHaveTextContent('Day 8 · needs fixing'))
    expect(await optionsOf(user, menu)).toContain('Day 1')
  })

  it('saves a plan again with its version and its ids', async () => {
    const fake = fakeApi({
      'GET /api/user': signedInAs(),
      'GET /api/plans/plan-ppl': savedPlan,
      'PUT /api/plans/plan-ppl': savedAgain,
    })
    const { router } = renderRoutes(routes, '/plans/plan-ppl/edit')
    const user = userEvent.setup()

    // The form starts from the plan
    const name = await screen.findByLabelText('Name')
    expect(name).toHaveValue('Push Pull Legs')
    await user.clear(name)
    await user.type(name, 'PPL')
    // On to the exercises, then the bench press
    await user.click(screen.getByRole('tab', { name: 'Exercises' }))
    await user.click(screen.getByRole('button', { name: /^Barbell Bench Press/ }))
    await user.type(screen.getByLabelText('Rest (seconds)'), '{Control>}a{/Control}150')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('the plan page')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/plans/plan-ppl')
    const body = sentBody(fake, '/api/plans/plan-ppl') as PlanInput
    expect(body.version).toBe(3)
    expect(body.name).toBe('PPL')
    expect(body.days.map(day => day.id)).toEqual(['day-a', 'day-b'])
    expect(body.days[0]?.items.map(item => [item.id, item.superset_group, item.rest_seconds])).toEqual([
      ['item-bench', null, 150],
      ['item-row', 1, null],
      ['item-pullup', 1, 90],
    ])
  })

  it('warns on the plan\'s page when the plan had been changed elsewhere', async () => {
    fakeApi({
      'GET /api/user': signedInAs(),
      'GET /api/plans/plan-ppl': savedPlan,
      'PUT /api/plans/plan-ppl': { status: 200, body: { data: testPlan(), meta: { changed_elsewhere: true } } },
    })
    // The real plan page this time, which reads the warning
    renderRoutes([...routes.filter(route => route.path !== 'plans/:id'), { path: 'plans/:id', element: <PlanDetailPage /> }], '/plans/plan-ppl/edit')

    await userEvent.click(await screen.findByRole('button', { name: 'Save' }))

    expect(await screen.findByText('This plan was changed somewhere else in the meantime. Your version was saved over it.')).toBeInTheDocument()
  })

  it('keeps the draft when leaving, and discards it on request', async () => {
    fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/plans/plan-ppl': savedPlan })
    const first = renderRoutes(routes, '/plans/plan-ppl/edit')
    await userEvent.type(await screen.findByLabelText('Goal'), ' and strength')
    // Leaving the editor: it disappears from the page
    first.unmount()

    // Coming back: the change is there, and so is the way to drop it
    renderRoutes(routes, '/plans/plan-ppl/edit')
    expect(await screen.findByLabelText('Goal')).toHaveValue('Hypertrophy and strength')
    expect(screen.getByText('Your unsaved changes are back: save them, or discard them.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Discard changes' }))

    expect(screen.getByLabelText('Goal')).toHaveValue('Hypertrophy')
    expect(localStorage.getItem('atleoplan.planDraft.plan-ppl.1')).toBeNull()
  })

  it('joins two exercises in a superset', async () => {
    const fake = fakeApi({
      'GET /api/user': signedInAs(),
      'GET /api/plans/plan-ppl': savedPlan,
      'PUT /api/plans/plan-ppl': savedAgain,
    })
    renderRoutes(routes, '/plans/plan-ppl/edit')
    const user = userEvent.setup()

    // Day A: the bench press, then the rows and the pull-ups in superset 1.
    // The bench press and the rows become a superset: the pull-ups are left alone
    await user.click(await screen.findByRole('tab', { name: 'Exercises' }))
    await user.click(screen.getByRole('checkbox', { name: 'Choose Barbell Bench Press' }))
    await user.click(screen.getByRole('checkbox', { name: 'Choose Bent Over Barbell Row' }))
    await user.click(screen.getByRole('button', { name: 'Join in superset (2)' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await screen.findByText('the plan page')
    const body = sentBody(fake, '/api/plans/plan-ppl') as PlanInput
    expect(body.days[0]?.items.map(item => [item.id, item.superset_group])).toEqual([
      ['item-bench', 1],
      ['item-row', 1],
      ['item-pullup', null],
    ])
  })

  it('shows the superset bar only while exercises are ticked', async () => {
    fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/plans/plan-ppl': savedPlan })
    renderRoutes(routes, '/plans/plan-ppl/edit')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('tab', { name: 'Exercises' }))
    expect(screen.queryByRole('region', { name: 'Selected exercises' })).not.toBeInTheDocument()

    // One tick: the bar asks for another, and cannot join yet
    await user.click(screen.getByRole('checkbox', { name: 'Choose Barbell Bench Press' }))
    const bar = screen.getByRole('region', { name: 'Selected exercises' })
    expect(bar).toHaveTextContent('Tick one more to make a superset')
    expect(within(bar).getByRole('button', { name: 'Join in superset (1)' })).toBeDisabled()

    await user.click(within(bar).getByRole('button', { name: 'Clear selection' }))
    expect(screen.queryByRole('region', { name: 'Selected exercises' })).not.toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Choose Barbell Bench Press' })).not.toBeChecked()
  })

  it('sets the number of days, naming the new ones with the next letters', async () => {
    fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/plans/plan-ppl': savedPlan })
    renderRoutes(routes, '/plans/plan-ppl/edit')
    const user = userEvent.setup()

    // Two days, then four: Day C and Day D, empty
    expect(await screen.findByLabelText('Number of days')).toHaveTextContent('2')
    await choose(user, screen.getByLabelText('Number of days'), '4')

    expect(screen.getByLabelText('Name of day 3')).toHaveValue('Day C')
    expect(screen.getByLabelText('Name of day 4')).toHaveValue('Day D')
    await user.click(screen.getByRole('tab', { name: 'Exercises' }))
    await user.click(screen.getByRole('tab', { name: 'Day D' }))
    expect(screen.getByText('No exercises yet: add them from the library.')).toBeInTheDocument()

    // Back to three: Day D is empty, so it goes without a question
    await user.click(screen.getByRole('tab', { name: 'Plan details' }))
    await choose(user, screen.getByLabelText('Number of days'), '3')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Name of day 4')).not.toBeInTheDocument()
  })

  it('asks before removing days that have exercises', async () => {
    const fake = fakeApi({
      'GET /api/user': signedInAs(),
      'GET /api/plans/plan-ppl': savedPlan,
      'PUT /api/plans/plan-ppl': savedAgain,
    })
    renderRoutes(routes, '/plans/plan-ppl/edit')
    const user = userEvent.setup()
    const count = await screen.findByLabelText('Number of days')

    // One day would remove Day B, which has the squat: the dialog asks.
    // Cancel keeps both days
    await choose(user, count, '1')
    const dialog = await screen.findByRole('alertdialog', { name: 'Remove Day B – Legs?' })
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(count).toHaveTextContent('2')
    expect(screen.getByLabelText('Name of day 2')).toHaveValue('Day B – Legs')

    // Asked again, and confirmed: Day B goes
    await choose(user, count, '1')
    await user.click(await screen.findByRole('button', { name: 'Remove' }))
    expect(screen.queryByLabelText('Name of day 2')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await screen.findByText('the plan page')
    const body = sentBody(fake, '/api/plans/plan-ppl') as PlanInput
    expect(body.days.map(day => day.id)).toEqual(['day-a'])
  })

  it('goes from tab to tab, and Back returns to the first step', async () => {
    fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/plans/plan-ppl': savedPlan })
    const { router } = renderRoutes(routes, '/plans/plan-ppl/edit')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('tab', { name: 'Exercises' }))
    expect(screen.getByRole('tab', { name: 'Day A – Push' })).toHaveAttribute('aria-selected', 'true')

    // Another tab replaces the first in the history
    await user.click(screen.getByRole('tab', { name: 'Day B – Legs' }))
    expect(screen.getByRole('tab', { name: 'Day B – Legs' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('button', { name: /^Barbell Squat/ })).toBeInTheDocument()
    expect(router.state.location.search).toBe('?day=2')

    // The history's Back (the phone's button): the details, not Day A
    await act(() => router.navigate(-1))
    expect(screen.getByLabelText('Name')).toHaveValue('Push Pull Legs')
    expect(router.state.location.search).toBe('')

    // The steps' own tab does the same
    await user.click(screen.getByRole('tab', { name: 'Exercises' }))
    await user.click(screen.getByRole('tab', { name: 'Plan details' }))
    expect(screen.getByLabelText('Name')).toHaveValue('Push Pull Legs')
    expect(router.state.location.pathname).toBe('/plans/plan-ppl/edit')
  })

  it('opens a day\'s tab from the address, and the first step for a day that does not exist', async () => {
    fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/plans/plan-ppl': savedPlan })
    const first = renderRoutes(routes, '/plans/plan-ppl/edit?day=2')
    expect(await screen.findByRole('tab', { name: 'Day B – Legs' })).toHaveAttribute('aria-selected', 'true')

    // Opened by its address, not from the first step: the details' tab
    // replaces the entry instead of going back in the history
    await userEvent.click(screen.getByRole('tab', { name: 'Plan details' }))
    expect(first.router.state.location.search).toBe('')
    expect(first.router.state.location.pathname).toBe('/plans/plan-ppl/edit')
    first.unmount()

    renderRoutes(routes, '/plans/plan-ppl/edit?day=9')
    expect(await screen.findByLabelText('Name')).toHaveValue('Push Pull Legs')
  })
  describe('with an exercise to add, from its page', () => {
    it('adds it at the end of the day asked, and leaves the address', async () => {
      const fake = fakeApi({
        'GET /api/user': signedInAs(),
        'GET /api/plans/plan-ppl': savedPlan,
        'GET /api/exercises/12': ok(testExercise()),
        'PUT /api/plans/plan-ppl': savedAgain,
      })
      // The exercise's page first, as a person gets there
      const { router } = renderRoutes(routes, '/plans')
      await act(() => router.navigate('/plans/plan-ppl/edit?add=12&day=2'))

      expect(await screen.findByRole('tab', { name: 'Day B – Legs' })).toHaveAttribute('aria-selected', 'true')
      expect(screen.getByText('«Barbell Bench Press» added at the end of Day B – Legs. Save to keep it.')).toBeInTheDocument()
      const panel = screen.getByRole('tabpanel', { name: 'Day B – Legs' })
      expect(within(panel).getAllByRole('button', { name: /^Barbell (Squat|Bench Press)/ }).map(row => row.textContent)).toEqual([
        expect.stringMatching(/^Barbell Squat/),
        expect.stringMatching(/^Barbell Bench Press/),
      ])
      // Kept as a draft, so a reload does not add it twice
      expect(router.state.location.search).toBe('?day=2')
      expect(localStorage.getItem('atleoplan.planDraft.plan-ppl.1')).not.toBeNull()

      await userEvent.click(screen.getByRole('button', { name: 'Save' }))
      expect(await screen.findByText('the plan page')).toBeInTheDocument()
      const body = sentBody(fake, '/api/plans/plan-ppl') as PlanInput
      expect(body.days[1]?.items.map(item => [item.exercise_id, item.sets.length])).toEqual([[40, 1], [12, 3]])
      // The editor's entry was replaced: Back returns to where the person came from
      await act(() => router.navigate(-1))
      expect(router.state.location.pathname).toBe('/plans')
    })

    it('forgets it, and says nothing more, on Discard changes', async () => {
      fakeApi({
        'GET /api/user': signedInAs(),
        'GET /api/plans/plan-ppl': savedPlan,
        'GET /api/exercises/12': ok(testExercise()),
      })
      renderRoutes(routes, '/plans/plan-ppl/edit?add=12&day=2')

      await userEvent.click(await screen.findByRole('button', { name: 'Discard changes' }))

      expect(within(screen.getByRole('tabpanel', { name: 'Day B – Legs' })).queryByRole('button', { name: /^Barbell Bench Press/ })).not.toBeInTheDocument()
      expect(screen.queryByText(/added at the end of/)).not.toBeInTheDocument()
      expect(localStorage.getItem('atleoplan.planDraft.plan-ppl.1')).toBeNull()
    })

    it('starts a new plan with it', async () => {
      fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/exercises/12': ok(testExercise()) })
      renderRoutes(routes, '/plans/new?add=12&day=1')

      expect(await screen.findByRole('tab', { name: 'Day A' })).toHaveAttribute('aria-selected', 'true')
      expect(screen.getByRole('button', { name: /^Barbell Bench Press/ })).toBeInTheDocument()
    })

    it('says so when the exercise cannot be read, and opens the plan as it is', async () => {
      fakeApi({
        'GET /api/user': signedInAs(),
        'GET /api/plans/plan-ppl': savedPlan,
        'GET /api/exercises/99': { status: 404, body: { message: 'Not found.' } },
      })
      const { router } = renderRoutes(routes, '/plans/plan-ppl/edit?add=99&day=2')

      expect(await screen.findByRole('alert')).toHaveTextContent('The exercise could not be added. Try again from its page.')
      expect(within(screen.getByRole('tabpanel', { name: 'Day B – Legs' })).getAllByRole('button', { name: /^Barbell/ })).toHaveLength(1)
      expect(router.state.location.search).toBe('?day=2')
      expect(localStorage.getItem('atleoplan.planDraft.plan-ppl.1')).toBeNull()
    })

    it('adds nothing to a day already full', async () => {
      const plan = testPlan()
      plan.days[1]!.items = Array.from({ length: 30 }, (_, index) => testPlanItem({ id: `item-${index}`, exercise_id: 40, exercise: testExercise({ id: 40, name: 'Barbell Squat' }) }))
      fakeApi({
        'GET /api/user': signedInAs(),
        'GET /api/plans/plan-ppl': ok(plan),
        'GET /api/exercises/12': ok(testExercise()),
      })
      renderRoutes(routes, '/plans/plan-ppl/edit?add=12&day=2')

      expect(await screen.findByRole('alert')).toHaveTextContent('«Barbell Bench Press» was not added: Day B – Legs already has as many exercises as a day can hold.')
      expect(within(screen.getByRole('tabpanel', { name: 'Day B – Legs' })).queryByRole('button', { name: /^Barbell Bench Press/ })).not.toBeInTheDocument()
    })
  })
})
