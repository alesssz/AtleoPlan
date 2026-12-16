import { describe, expect, it } from 'vitest'
import { countsReps, fieldRules, isTimed } from './logging-rules'

describe('the logging rules', () => {
  it('asks each type for its own measure, and lets the weight be left out', () => {
    expect(fieldRules('weight_reps')).toEqual({ required: ['reps'], optional: ['weight'] })
    expect(fieldRules('reps')).toEqual({ required: ['reps'], optional: ['weight'] })
    expect(fieldRules('time')).toEqual({ required: ['seconds'], optional: ['weight'] })
    expect(fieldRules('distance')).toEqual({ required: ['meters'], optional: ['weight'] })
  })

  it('asks for the seconds too of reps done for time, and only of those', () => {
    expect(fieldRules('reps', true)).toEqual({ required: ['reps', 'seconds'], optional: ['weight'] })
    expect(fieldRules('time', true)).toEqual(fieldRules('time'))
  })

  it('counts weight × reps and reps in reps', () => {
    expect((['weight_reps', 'reps', 'time', 'distance'] as const).filter(countsReps)).toEqual(['weight_reps', 'reps'])
  })

  it('calls timed a set logged by time, or reps done for time', () => {
    expect(isTimed('time', false)).toBe(true)
    expect(isTimed('reps', true)).toBe(true)
    expect(isTimed('reps', false)).toBe(false)
    expect(isTimed('distance', true)).toBe(false)
  })
})
