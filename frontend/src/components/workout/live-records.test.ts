/*
 * The live records' rules: the same cases as the server's RecordsTest, so the
 * badge and the Records tab cannot disagree.
 */
import { describe, expect, it } from 'vitest'
import type { PersonalRecord } from '@/api/progress'
import { brokenSets, recordsBroken, recordValues, type RecordSet } from './live-records'

function set(id: string, values: Partial<RecordSet>): RecordSet & { id: string } {
  return { id, set_type: 'normal', weight_kg: null, reps: null, duration_seconds: null, distance_meters: null, ...values }
}

function best(kind: PersonalRecord['kind'], values: Partial<PersonalRecord['set']>): PersonalRecord {
  return { kind, set: { weight_kg: null, reps: null, duration_seconds: null, distance_meters: null, ...values }, session: { id: 'before', started_at: '2026-11-01T18:00:00Z' } }
}

describe('recordValues', () => {
  it('scores each kind of each logging type as the server does', () => {
    expect(recordValues(set('a', { weight_kg: '80.000', reps: 8 }), 'weight_reps')).toEqual({ heaviest: 80, e1rm: 80 * (1 + 8 / 30) })
    expect(recordValues(set('a', { weight_kg: 10, reps: 6 }), 'reps')).toEqual({ heaviest: 10, most_reps: 6 })
    expect(recordValues(set('a', { reps: 12 }), 'reps')).toEqual({ most_reps: 12 })
    expect(recordValues(set('a', { weight_kg: 20, duration_seconds: 45 }), 'time')).toEqual({ heaviest: 20, longest: 45 })
    expect(recordValues(set('a', { distance_meters: 400 }), 'distance')).toEqual({ longest: 400 })
    // Reps for time: only the fastest, the most reps then the fewest seconds
    expect(recordValues(set('a', { weight_kg: 10, reps: 50, duration_seconds: 140 }), 'reps')).toEqual({ fastest: 50_000_000 - 140 })
  })
})

describe('brokenSets', () => {
  it('marks the sets that beat the records before, each kind once until beaten again', () => {
    const bests = [best('e1rm', { weight_kg: '80.000', reps: 8 }), best('heaviest', { weight_kg: '85.000', reps: 5 })]
    const sets = [
      set('w', { set_type: 'warm_up', weight_kg: 100, reps: 1 }),
      set('1', { weight_kg: 82.5, reps: 8 }),
      set('2', { weight_kg: 82.5, reps: 8 }),
      set('3', { weight_kg: 90, reps: 3 }),
      set('4', { weight_kg: 85, reps: 8 }),
    ]

    expect(brokenSets(sets, bests, 'weight_reps')).toEqual([
      { id: '1', kinds: ['e1rm'] },
      { id: '3', kinds: ['heaviest'] },
      { id: '4', kinds: ['e1rm'] },
    ])
  })

  it('breaks nothing without a record before: the first time sets them', () => {
    expect(brokenSets([set('1', { weight_kg: 80, reps: 8 }), set('2', { weight_kg: 90, reps: 8 })], [], 'weight_reps')).toEqual([])
  })

  it('breaks nothing with a tie', () => {
    expect(brokenSets([set('1', { weight_kg: 80, reps: 8 })], [best('e1rm', { weight_kg: '80.000', reps: 8 })], 'weight_reps')).toEqual([])
  })

  it('compares reps done for time with the fastest only', () => {
    const bests = [best('fastest', { reps: 50, duration_seconds: 150 })]

    expect(brokenSets([set('1', { reps: 50, duration_seconds: 140 })], bests, 'reps')).toEqual([{ id: '1', kinds: ['fastest'] }])
    expect(brokenSets([set('1', { reps: 50, duration_seconds: 160 })], bests, 'reps')).toEqual([])
  })

  it('breaks the longest hold and the heaviest carry', () => {
    expect(brokenSets([set('1', { weight_kg: 20, duration_seconds: 60 })], [best('longest', { duration_seconds: 45 }), best('heaviest', { weight_kg: '20.000', duration_seconds: 30 })], 'time'))
      .toEqual([{ id: '1', kinds: ['longest'] }])
    expect(brokenSets([set('1', { weight_kg: 32, distance_meters: 400 })], [best('longest', { distance_meters: 500 }), best('heaviest', { weight_kg: '24.000', distance_meters: 400 })], 'distance'))
      .toEqual([{ id: '1', kinds: ['heaviest'] }])
  })
})

describe('recordsBroken', () => {
  it('gives each kind once, with the best set that broke it', () => {
    const sets = [set('1', { weight_kg: 85, reps: 5 }), set('2', { weight_kg: 90, reps: 2 })]

    expect(recordsBroken(sets, [best('heaviest', { weight_kg: '80.000', reps: 8 })], 'weight_reps')).toEqual([{ kind: 'heaviest', set: sets[1] }])
  })
})
