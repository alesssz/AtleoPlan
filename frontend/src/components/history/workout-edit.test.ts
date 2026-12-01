import { describe, expect, it } from 'vitest'
import { testExercise } from '@/test/exercise-helpers'
import { testSessionDetail } from '@/test/session-helpers'
import { addedSet, editedDetail, editFrom, editProblems, editToInput } from './workout-edit'

describe('workout-edit', () => {
  it('sends a workout left alone back exactly as it came', () => {
    const session = testSessionDetail({ feeling: 4, notes: 'Good' })

    const input = editToInput(session, editFrom(session, 'kg', 'en'), 'kg')

    expect(input).toMatchObject({ plan_id: 'plan-ppl', plan_day_id: 'day-a', started_at: session.started_at, finished_at: session.finished_at, duration_seconds: 2700, feeling: 4, notes: 'Good' })
    expect(input.exercises[0]!.sets.map(set => [set.id, set.set_type, set.weight_kg, set.reps])).toEqual([['ls-1', 'warm_up', 40, 10], ['ls-2', 'normal', 80, 8], ['ls-3', 'normal', 80, 8]])
    expect(input.exercises[1]!.sets).toEqual([])
  })

  it('keeps a weight read in pounds and left alone to the gram', () => {
    const session = testSessionDetail()
    session.exercises[0]!.sets[1]!.weight_kg = '61.235'

    const edit = editFrom(session, 'lb', 'en')
    // Shown rounded, 135 lb
    expect(edit.exercises[0]!.sets[1]!.weight).toBe('135')

    expect(editToInput(session, edit, 'lb').exercises[0]!.sets[1]!.weight_kg).toBe(61.235)
  })

  it('turns what was changed into kilograms and whole numbers, typed in the user\'s language', () => {
    const session = testSessionDetail()
    const edit = editFrom(session, 'lb', 'it')
    edit.exercises[0]!.sets[2] = { ...edit.exercises[0]!.sets[2]!, weight: '180,5', reps: '6' }

    const set = editToInput(session, edit, 'lb').exercises[0]!.sets[2]!

    // 180.5 × 0.45359237
    expect(set.weight_kg).toBe(81.873)
    expect(set.reps).toBe(6)
  })

  it('adds a set like the last one, done when the workout ended, or an empty one to a skipped exercise', () => {
    const session = testSessionDetail()
    const edit = editFrom(session, 'kg', 'en')

    const repeat = addedSet(edit.exercises[0]!, session)
    expect(repeat).toMatchObject({ set_type: 'normal', weight: '80', reps: '8', completed_at: session.finished_at, original: null })
    expect(repeat.id).not.toBe('ls-3')
    expect(addedSet(edit.exercises[1]!, session)).toMatchObject({ set_type: 'normal', weight: '', reps: '' })
  })

  it('finds what the server would refuse: a required value empty, or out of range', () => {
    const session = testSessionDetail()
    session.exercises.push({ id: 'se-3', exercise_id: 91, plan_item_id: null, superset_group: null, notes: null, exercise: testExercise({ id: 91, name: 'Plank', logging_type: 'time' }), sets: [{ id: 'ls-9', set_type: 'normal', weight_kg: null, reps: null, duration_seconds: 60, distance_meters: null, completed_at: session.started_at }] })
    const edit = editFrom(session, 'kg', 'en')
    expect(editProblems(edit, 'kg').size).toBe(0)

    const sets = edit.exercises[0]!.sets
    sets[0] = { ...sets[0]!, reps: '' }
    sets[1] = { ...sets[1]!, weight: '-5' }
    sets[2] = { ...sets[2]!, weight: '', reps: '10000' }
    edit.exercises[2]!.sets[0] = { ...edit.exercises[2]!.sets[0]!, seconds: 'abc' }

    // An empty weight is a set with the body alone: allowed
    expect([...editProblems(edit, 'kg')].sort()).toEqual(['ls-1.reps', 'ls-2.weight', 'ls-3.reps', 'ls-9.seconds'])
  })

  it('keeps the weight of a hold, and checks it as the others', () => {
    const session = testSessionDetail()
    session.exercises.push({ id: 'se-3', exercise_id: 92, plan_item_id: null, superset_group: null, notes: null, exercise: testExercise({ id: 92, name: 'Plate Pinch', logging_type: 'time' }), sets: [{ id: 'ls-9', set_type: 'normal', weight_kg: '20.000', reps: null, duration_seconds: 45, distance_meters: null, completed_at: session.started_at }] })
    const edit = editFrom(session, 'kg', 'en')
    expect(edit.exercises[2]!.sets[0]!.weight).toBe('20')

    edit.exercises[2]!.sets[0] = { ...edit.exercises[2]!.sets[0]!, weight: '25' }
    expect(editToInput(session, edit, 'kg').exercises[2]!.sets[0]).toMatchObject({ weight_kg: 25, duration_seconds: 45 })
    edit.exercises[2]!.sets[0] = { ...edit.exercises[2]!.sets[0]!, weight: '-1' }
    expect([...editProblems(edit, 'kg')]).toEqual(['ls-9.weight'])
  })

  it('keeps a race\'s time, and requires it', () => {
    const session = testSessionDetail()
    session.exercises[1]!.sets = [{ id: 'ls-7', set_type: 'normal', weight_kg: null, reps: 50, duration_seconds: 72, distance_meters: null, completed_at: session.started_at }]
    const edit = editFrom(session, 'kg', 'en')
    expect(edit.exercises[1]!.forTime).toBe(true)

    edit.exercises[1]!.sets[0] = { ...edit.exercises[1]!.sets[0]!, seconds: '65' }
    expect(editToInput(session, edit, 'kg').exercises[1]!.sets[0]).toMatchObject({ reps: 50, duration_seconds: 65 })
    edit.exercises[1]!.sets[0] = { ...edit.exercises[1]!.sets[0]!, seconds: '' }
    expect([...editProblems(edit, 'kg')]).toEqual(['ls-7.seconds'])
  })

  it('shows the edited workout with its totals worked out as the server would', () => {
    const session = testSessionDetail()
    const edit = editFrom(session, 'kg', 'en')
    edit.exercises[1]!.sets.push({ ...addedSet(edit.exercises[1]!, session), reps: '10' })

    const detail = editedDetail(session, editToInput(session, edit, 'kg'))

    // The warm-up left out: 2 sets of 8 and one of 10
    expect(detail).toMatchObject({ exercises_done: 2, sets_done: 3, reps_done: 26 })
    expect(detail.exercises[0]!.sets[1]!.weight_kg).toBe('80.000')
    expect(detail.exercises[1]!.sets[0]!.reps).toBe(10)
  })
})
