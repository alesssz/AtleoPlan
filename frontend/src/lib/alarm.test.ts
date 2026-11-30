import { describe, expect, it, vi } from 'vitest'
import { fakeAudio } from '@/test/audio-helpers'
import { alarmOptions, countdownStep, MAX_GAIN, previewTick, previewTone, restOver, TIMER_TICKS, TIMER_TONES } from './alarm'

const QUIET = { sound: true, vibration: false, tick: 'beep', tone: 'beeps' } as const

describe('alarm', () => {
  it('plays the two beeps at 0.25 by default, as before there was a choice', () => {
    const { played } = fakeAudio()

    restOver(alarmOptions({ timer_sound: true, timer_vibration: false, timer_tone: 'beeps', timer_tick: 'beep', timer_volume: 50 }))

    expect(played).toEqual([{ frequency: 880, gain: 0.25 }, { frequency: 880, gain: 0.25 }])
  })

  it('plays every tone and every countdown, each note under the loudest gain', () => {
    for (const tone of TIMER_TONES) {
      const { played } = fakeAudio()
      restOver({ ...QUIET, tone, volume: 100 })
      expect(played.length, tone).toBeGreaterThan(0)
      expect(Math.max(...played.map(note => note.gain)), tone).toBeLessThanOrEqual(MAX_GAIN)
    }
    for (const tick of TIMER_TICKS) {
      const { played } = fakeAudio()
      countdownStep({ ...QUIET, tick, volume: 100 }, false)
      countdownStep({ ...QUIET, tick, volume: 100 }, true)
      expect(played.length, tick).toBeGreaterThan(1)
    }
  })

  it('plays at the volume chosen', () => {
    const { played } = fakeAudio()

    restOver({ ...QUIET, tone: 'tubular_bell', volume: 100 })
    const loud = played[0]!.gain
    played.length = 0
    restOver({ ...QUIET, tone: 'tubular_bell', volume: 20 })

    expect(played[0]!.gain).toBeCloseTo(loud / 5)
  })

  it('makes no sound with the sound off or the volume at 0, and still vibrates in the tone\'s pattern', () => {
    const { contexts } = fakeAudio()
    const vibrate = vi.fn()
    vi.stubGlobal('navigator', { vibrate })

    restOver({ ...QUIET, sound: false, vibration: true, tone: 'tubular_bell', volume: 80 })
    countdownStep({ ...QUIET, tick: 'wood', volume: 0 }, true)

    expect(contexts()).toBe(0)
    expect(vibrate).toHaveBeenCalledWith([500])
  })

  it('counts down in the sound chosen: the beep\'s 660 Hz tick and 1046 Hz start', () => {
    const { played } = fakeAudio()

    countdownStep({ ...QUIET, volume: 20 }, false)
    countdownStep({ ...QUIET, volume: 20 }, true)

    expect(played).toEqual([{ frequency: 660, gain: 0.1 }, { frequency: 1046, gain: 0.1 }])
  })

  it('lets Profile hear a tone, and a whole countdown, with the sound off', () => {
    const { played, contexts } = fakeAudio()

    previewTone('marimba', 50)
    previewTick('beep', 50)

    // The countdown's four steps in one sound
    expect(contexts()).toBe(2)
    expect(played.slice(-4).map(note => note.frequency)).toEqual([660, 660, 660, 1046])
  })

  it('falls back to the first sounds at half volume for a user kept from before the choice', () => {
    expect(alarmOptions({ timer_sound: true, timer_vibration: true } as Parameters<typeof alarmOptions>[0])).toEqual({ sound: true, vibration: true, tone: 'beeps', tick: 'beep', volume: 50 })
    expect(alarmOptions(undefined)).toEqual({ sound: true, vibration: true, tone: 'beeps', tick: 'beep', volume: 50 })
  })
})
