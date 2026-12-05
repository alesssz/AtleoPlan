import { describe, expect, it } from 'vitest'
import type { DoneExercise, ExerciseWorkout } from '@/api/progress'
import { testExercise } from '@/test/exercise-helpers'
import { testExerciseWorkout } from '@/test/session-helpers'
import { bestOf, kindsOf, lastVerdict, periodStart, progressOf, repsAtEachWeight, sortDone } from './exercise-progress'

describe('progressOf', () => {
  it('gives weight × reps the best set\'s estimated one-rep max, its volume, and the verdict against the workout before', () => {
    const progress = progressOf([
      testExerciseWorkout(20, [{ set_type: 'warm_up', weight_kg: '40.000', reps: 10 }, { weight_kg: '82.500', reps: 8 }, { weight_kg: '82.500', reps: 6 }]),
      testExerciseWorkout(10, [{ weight_kg: '80.000', reps: 8 }]),
    ], 'weight_reps', 'plain')

    expect(progress.map(entry => entry.workout.session.id)).toEqual(['w-20', 'w-10'])
    expect(progress[0]!.measure).toBeCloseTo(82.5 * (1 + 8 / 30))
    // Warm-ups left out of the volume
    expect(progress[0]!.volumeKg).toBe(82.5 * 14)
    expect(progress[0]!.comparison.verdict).toBe('better')
    expect(progress[1]!.comparison.verdict).toBe('first')
  })

  it('draws the most reps for reps, whatever the weight added', () => {
    const [entry] = progressOf([testExerciseWorkout(20, [{ weight_kg: '10.000', reps: 5 }, { reps: 12 }])], 'reps', 'plain')

    expect(entry!.measure).toBe(12)
    // The best set is still the weighted one
    expect(entry!.comparison.best.weight_kg).toBe('10.000')
    expect(entry!.volumeKg).toBeNull()
  })

  it('draws the longest for time and distance', () => {
    expect(progressOf([testExerciseWorkout(20, [{ duration_seconds: 45 }, { duration_seconds: 60 }])], 'time', 'plain')[0]!.measure).toBe(60)
    expect(progressOf([testExerciseWorkout(20, [{ distance_meters: 400 }, { distance_meters: 2000 }])], 'distance', 'plain')[0]!.measure).toBe(2000)
  })

  it('keeps reps done for time apart, measured by the seconds, compared only with each other', () => {
    const workouts = [
      testExerciseWorkout(25, [{ reps: 50, duration_seconds: 140 }]),
      testExerciseWorkout(20, [{ reps: 12 }, { reps: 12 }]),
      testExerciseWorkout(15, [{ reps: 50, duration_seconds: 150 }]),
    ]

    expect(kindsOf(workouts, 'reps')).toEqual(['plain', 'timed'])
    const timed = progressOf(workouts, 'reps', 'timed')
    expect(timed.map(entry => entry.measure)).toEqual([140, 150])
    expect(timed[0]!.comparison.verdict).toBe('better')
    expect(progressOf(workouts, 'reps', 'plain').map(entry => entry.workout.session.id)).toEqual(['w-20'])
  })

  it('leaves out a workout with warm-ups only', () => {
    expect(progressOf([testExerciseWorkout(20, [{ set_type: 'warm_up', weight_kg: '40.000', reps: 10 }])], 'weight_reps', 'plain')).toEqual([])
  })
})

describe('kindsOf', () => {
  it('has one kind for time and distance, which always have their own measure', () => {
    expect(kindsOf([testExerciseWorkout(20, [{ duration_seconds: 45 }])], 'time')).toEqual(['plain'])
  })
})

describe('bestOf', () => {
  it('finds the workout of the best set of all', () => {
    const progress = progressOf([
      testExerciseWorkout(25, [{ weight_kg: '80.000', reps: 8 }]),
      testExerciseWorkout(20, [{ weight_kg: '85.000', reps: 8 }]),
      testExerciseWorkout(15, [{ weight_kg: '90.000', reps: 3 }]),
    ], 'weight_reps', 'plain')

    expect(bestOf(progress, 'weight_reps')!.workout.session.id).toBe('w-20')
    expect(bestOf([], 'weight_reps')).toBeNull()
  })
})

describe('repsAtEachWeight', () => {
  it('gives the most reps at each weight, the heaviest first, with when it was first done', () => {
    const progress = progressOf([
      testExerciseWorkout(25, [{ weight_kg: '80.000', reps: 8 }, { weight_kg: '100.000', reps: 2 }]),
      testExerciseWorkout(20, [{ set_type: 'warm_up', weight_kg: '100.000', reps: 9 }, { weight_kg: '80.000', reps: 8 }]),
      testExerciseWorkout(15, [{ weight_kg: '80.000', reps: 6 }]),
    ], 'weight_reps', 'plain')

    expect(repsAtEachWeight(progress)).toEqual([
      { weightKg: 100, reps: 2, startedAt: new Date(2026, 10, 25, 18).toISOString() },
      { weightKg: 80, reps: 8, startedAt: new Date(2026, 10, 20, 18).toISOString() },
    ])
  })
})

describe('periodStart', () => {
  it('goes back calendar months to the device\'s midnight, and nowhere for all', () => {
    expect(periodStart('1m', new Date(2026, 11, 3, 15))).toEqual(new Date(2026, 10, 3))
    expect(periodStart('3m', new Date(2026, 11, 3, 15))).toEqual(new Date(2026, 8, 3))
    expect(periodStart('1y', new Date(2026, 11, 3, 15))).toEqual(new Date(2025, 11, 3))
    expect(periodStart('all', new Date(2026, 11, 3))).toBeNull()
  })

  it('stops at the end of a shorter month', () => {
    expect(periodStart('1m', new Date(2026, 2, 31))).toEqual(new Date(2026, 1, 28))
  })
})

describe('lastVerdict', () => {
  function done(recent: ExerciseWorkout[], loggingType: 'weight_reps' | 'reps' = 'weight_reps', name = 'Bench', workouts = recent.length, lastDay = 25): DoneExercise {
    return { exercise: testExercise({ name, logging_type: loggingType }), last_done_at: `2026-11-${lastDay}T18:00:00Z`, workouts, recent }
  }

  it('says how the last workout went against the one before', () => {
    expect(lastVerdict(done([testExerciseWorkout(25, [{ weight_kg: '82.500', reps: 8 }]), testExerciseWorkout(20, [{ weight_kg: '80.000', reps: 8 }])]))).toBe('better')
    expect(lastVerdict(done([testExerciseWorkout(25, [{ weight_kg: '80.000', reps: 8 }])]))).toBe('first')
  })

  it('compares reps done for time with the last done the same way, further back', () => {
    const recent = [testExerciseWorkout(25, [{ reps: 50, duration_seconds: 150 }]), testExerciseWorkout(22, [{ reps: 12 }]), testExerciseWorkout(20, [{ reps: 50, duration_seconds: 140 }])]
    expect(lastVerdict(done(recent, 'reps'))).toBe('worse')
  })

  it('has none when the last workout had warm-ups only', () => {
    expect(lastVerdict(done([testExerciseWorkout(25, [{ set_type: 'warm_up', weight_kg: '40.000', reps: 10 }]), testExerciseWorkout(20, [{ weight_kg: '80.000', reps: 8 }])]))).toBeNull()
    expect(lastVerdict(done([]))).toBeNull()
  })

  it('orders by the most workouts, the latest or the name, ties going to the latest', () => {
    const entries = [done([], 'reps', 'Curl', 3, 10), done([], 'reps', 'Bench', 3, 20), done([], 'reps', 'Squat', 9, 15)]
    expect(sortDone(entries, 'frequent', 'en').map(entry => entry.exercise.name)).toEqual(['Squat', 'Bench', 'Curl'])
    expect(sortDone(entries, 'recent', 'en').map(entry => entry.exercise.name)).toEqual(['Bench', 'Squat', 'Curl'])
    expect(sortDone(entries, 'name', 'en').map(entry => entry.exercise.name)).toEqual(['Bench', 'Curl', 'Squat'])
  })
})
