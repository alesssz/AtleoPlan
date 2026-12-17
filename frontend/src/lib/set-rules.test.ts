import { describe, expect, it } from 'vitest'
import i18n from '@/i18n'
import { estimatedOneRepMax, hasTimedSets, lastTimeOfKind, setName, setNumber, setNumbers, workingSets, type TypedSetValues } from './set-rules'

function set(type: TypedSetValues['set_type'], values: Partial<TypedSetValues> = {}): TypedSetValues {
  return { set_type: type, weight_kg: null, reps: 10, duration_seconds: null, distance_meters: null, ...values }
}

describe('estimatedOneRepMax', () => {
  it('is Epley\'s formula', () => {
    expect(estimatedOneRepMax(80, 8)).toBeCloseTo(101.333, 3)
    expect(estimatedOneRepMax(100, 0)).toBe(100)
  })
})

describe('workingSets', () => {
  it('leaves the warm-ups out, and keeps drop and failure sets', () => {
    const sets = [set('warm_up'), set('normal'), set('drop'), set('failure')]

    expect(workingSets(sets).map(entry => entry.set_type)).toEqual(['normal', 'drop', 'failure'])
  })
})

describe('last time of the same kind', () => {
  it('tells timed sets from plain ones, and finds last time done the same way', () => {
    const race = set('normal', { reps: 50, duration_seconds: 72 })
    const plain = { exercise_id: 31, sets: [set('normal'), set('normal')] }
    const timed = { exercise_id: 31, sets: [race] }

    expect(hasTimedSets([race])).toBe(true)
    expect(hasTimedSets(plain.sets)).toBe(false)
    expect(lastTimeOfKind([plain, timed], 31, true)).toBe(timed)
    expect(lastTimeOfKind([plain, timed], 31, false)).toBe(plain)
    expect(lastTimeOfKind([plain], 31, true)).toBeUndefined()
    expect(lastTimeOfKind([plain, timed], 12, false)).toBeUndefined()
  })
})

describe('setNumbers', () => {
  it('counts warm-ups apart, so the sets that count start from 1', () => {
    const sets = [set('warm_up'), set('warm_up'), set('normal'), set('drop'), set('normal')]

    expect(setNumbers(sets)).toEqual([
      { warmUp: true, number: 1 },
      { warmUp: true, number: 2 },
      { warmUp: false, number: 1 },
      { warmUp: false, number: 2 },
      { warmUp: false, number: 3 },
    ])
  })

  it('names a set, and reads one past the end as a set that counts', () => {
    const sets = [set('warm_up'), set('normal')]
    const t = i18n.getFixedT('en')

    expect(setName(setNumber(sets, 0), t)).toBe(t('workout.warmUpName', { number: 1 }))
    expect(setName(setNumber(sets, 1), t)).toBe(t('workout.setName', { number: 1 }))
    expect(setNumber(sets, 4)).toEqual({ warmUp: false, number: 5 })
  })
})
