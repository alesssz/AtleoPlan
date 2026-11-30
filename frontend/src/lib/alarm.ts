/*
 * The signals of workout mode, felt and heard, as the user's timer_vibration
 * and timer_sound ask: the end of a rest or of a hold, in the tone the user
 * chose (timer_tone), and the countdown's "3, 2, 1" and start (timer_tick),
 * before a timed set and before a hold's end. Synthesised with Web Audio, no
 * sound file to download or keep offline; iPhones ignore navigator.vibrate().
 * Both are guarded, so a browser or a test without them gets nothing.
 */
import type { User } from '@/api/auth'

/** The end of a rest's sounds; the backend's TimerTone has the same names. */
export const TIMER_TONES = ['beeps', 'marimba', 'marimba_up', 'doorbell', 'tubular_bell', 'boxing_bell', 'boxing_bell_once', 'singing_bowl', 'pling', 'arpeggio', 'level_up', 'soft_beeps'] as const
export type TimerTone = typeof TIMER_TONES[number]

/** The countdown's sounds; the backend's TimerTick has the same names. */
export const TIMER_TICKS = ['beep', 'wood', 'marimba', 'click', 'race'] as const
export type TimerTick = typeof TIMER_TICKS[number]

export interface AlarmOptions {
  sound: boolean
  vibration: boolean
  tone: TimerTone
  tick: TimerTick
  /** 0 to 100, a share of the phone's own volume. */
  volume: number
}

/**
 * The user's choices, with the defaults for a user kept on the phone from
 * before the tones and the volume existed.
 */
export function alarmOptions(user: Pick<User, 'timer_sound' | 'timer_vibration' | 'timer_tone' | 'timer_tick' | 'timer_volume'> | null | undefined): AlarmOptions {
  return {
    sound: user?.timer_sound ?? true,
    vibration: user?.timer_vibration ?? true,
    tone: user?.timer_tone ?? 'beeps',
    tick: user?.timer_tick ?? 'beep',
    volume: user?.timer_volume ?? 50,
  }
}

/** A partial of a note: its pitch as a multiple of the note's, its level, how long it lasts as a share of the note. */
interface Partial {
  ratio: number
  level: number
  decay?: number
}

interface Note {
  /** Seconds after the sound starts. */
  at?: number
  frequency: number
  length: number
  type?: OscillatorType
  /** Of the volume chosen, for a note mixed under others. */
  level?: number
  /** Seconds to reach full level: a few milliseconds keep a note from clicking, more make it soft. */
  attack?: number
  partials?: Partial[]
  /** A low-pass filter's cut-off, rounding a square or triangle wave. */
  lowpass?: number
  /** The pitch the note slides to. */
  glide?: number
}

/** What a sound may play: notes, and a wooden knock. */
interface Synth {
  note: (note: Note) => void
  knock: (at: number, frequency: number, level?: number) => void
}

type Sound = (synth: Synth) => void

const PURE: Partial[] = [{ ratio: 1, level: 1 }]
// A struck bar of wood: the fundamental, and two high partials that die fast
const MARIMBA: Partial[] = [{ ratio: 1, level: 1 }, { ratio: 4, level: 0.25, decay: 0.25 }, { ratio: 10, level: 0.06, decay: 0.1 }]
// A tube's partials are not multiples of the fundamental: that is the bell
const TUBE: Partial[] = [{ ratio: 1, level: 1 }, { ratio: 2.76, level: 0.45, decay: 0.6 }, { ratio: 5.4, level: 0.25, decay: 0.35 }, { ratio: 8.93, level: 0.12, decay: 0.2 }]
const BOXING: Partial[] = [{ ratio: 1, level: 1 }, { ratio: 1.47, level: 0.7, decay: 0.8 }, { ratio: 2.09, level: 0.5, decay: 0.6 }, { ratio: 2.56, level: 0.35, decay: 0.5 }, { ratio: 3.9, level: 0.2, decay: 0.3 }]
const ROUND: Partial[] = [{ ratio: 1, level: 1 }, { ratio: 2, level: 0.35, decay: 0.7 }, { ratio: 3, level: 0.12, decay: 0.4 }]

/** Each end-of-rest sound, with the vibration that goes with it. */
const TONES: Record<TimerTone, { pattern: number[], play: Sound }> = {
  // The first sound of the app, kept as it was
  beeps: { pattern: [200, 100, 200], play: (s) => {
    s.note({ frequency: 880, length: 0.3, attack: 0.001 })
    s.note({ at: 0.4, frequency: 880, length: 0.3, attack: 0.001 })
  } },
  marimba: { pattern: [120, 60, 250], play: (s) => {
    s.note({ frequency: 784, length: 0.5, partials: MARIMBA, attack: 0.003 })
    s.note({ at: 0.16, frequency: 1047, length: 0.7, partials: MARIMBA, attack: 0.003 })
  } },
  marimba_up: { pattern: [100, 40, 100, 40, 250], play: s => [785, 989, 1176].forEach((frequency, index) => s.note({ at: index * 0.12, frequency, length: 0.6, partials: MARIMBA, attack: 0.003 })) },
  doorbell: { pattern: [250, 200, 400], play: (s) => {
    s.note({ frequency: 659, length: 1.1, partials: ROUND, attack: 0.004 })
    s.note({ at: 0.45, frequency: 523, length: 1.4, partials: ROUND, attack: 0.004 })
  } },
  tubular_bell: { pattern: [500], play: s => s.note({ frequency: 784, length: 2.2, partials: TUBE, attack: 0.002, level: 0.8 }) },
  boxing_bell: { pattern: [150, 200, 150, 200, 150], play: s => [0, 0.35, 0.7].forEach(at => s.note({ at, frequency: 1100, length: 0.9, partials: BOXING, attack: 0.001, level: 0.5 })) },
  boxing_bell_once: { pattern: [500], play: s => s.note({ frequency: 1100, length: 1.6, partials: BOXING, attack: 0.001, level: 0.55 }) },
  // Two pitches a few hertz apart beat against each other: the bowl's wobble
  singing_bowl: { pattern: [700], play: (s) => {
    s.note({ frequency: 392, length: 2.6, partials: [{ ratio: 1, level: 1 }, { ratio: 2.71, level: 0.4, decay: 0.7 }], attack: 0.03, level: 0.6 })
    s.note({ frequency: 394.5, length: 2.6, attack: 0.03, level: 0.4 })
  } },
  pling: { pattern: [80, 60, 120], play: (s) => {
    s.note({ frequency: 1568, glide: 1319, length: 0.35, partials: ROUND, attack: 0.002 })
    s.note({ at: 0.18, frequency: 2093, glide: 1760, length: 0.5, partials: ROUND, attack: 0.002, level: 0.8 })
  } },
  arpeggio: { pattern: [60, 30, 60, 30, 60, 30, 200], play: s => [523, 659, 784, 1047].forEach((frequency, index) => s.note({ at: index * 0.09, frequency, length: index === 3 ? 0.7 : 0.3, type: 'triangle', lowpass: 2500, attack: 0.01 })) },
  level_up: { pattern: [80, 40, 80, 40, 250], play: s => [523, 784, 1047].forEach((frequency, index) => s.note({ at: index * 0.1, frequency, length: index === 2 ? 0.5 : 0.14, type: 'square', lowpass: 1800, attack: 0.004, level: 0.35 })) },
  soft_beeps: { pattern: [200, 100, 200], play: s => [880, 1109].forEach((frequency, index) => s.note({ at: index * 0.22, frequency, length: 0.28, partials: ROUND, attack: 0.012 })) },
}

/** Each countdown: a tick for "3, 2, 1", and the start's sound. */
const TICKS: Record<TimerTick, { tick: Sound, go: Sound }> = {
  // The first countdown of the app, kept as it was
  beep: { tick: s => s.note({ frequency: 660, length: 0.12, attack: 0.001 }), go: s => s.note({ frequency: 1046, length: 0.45, attack: 0.001 }) },
  wood: { tick: s => s.knock(0, 1700), go: s => s.knock(0, 2400, 1.2) },
  marimba: { tick: s => s.note({ frequency: 1047, length: 0.22, partials: MARIMBA, attack: 0.002 }), go: s => s.note({ frequency: 1568, length: 0.5, partials: MARIMBA, attack: 0.002 }) },
  click: { tick: s => s.note({ frequency: 1200, length: 0.05, attack: 0.001, level: 0.8 }), go: s => s.note({ frequency: 1600, length: 0.25, partials: ROUND, attack: 0.002 }) },
  race: { tick: s => s.note({ frequency: 587, length: 0.18, partials: ROUND, attack: 0.006 }), go: s => s.note({ frequency: 1175, length: 0.6, partials: ROUND, attack: 0.006 }) },
}

/**
 * The gain of the loudest volume: above about 1 a sine clips, and a note's
 * partials add up. 50, the default, is the 0.25 of before the choice.
 */
export const MAX_GAIN = 0.5

/** The end of a rest, or a hold reaching its target, in the user's tone. */
export function restOver(options: AlarmOptions): void {
  const { pattern, play } = TONES[options.tone] ?? TONES.beeps
  signal(options, pattern, play)
}

/**
 * One step of a countdown: a tick for "3, 2, 1", the start's sound for 0,
 * in the user's countdown sound.
 */
export function countdownStep(options: AlarmOptions, go: boolean): void {
  const sounds = TICKS[options.tick] ?? TICKS.beep
  signal(options, go ? [300] : [60], go ? sounds.go : sounds.tick)
}

/** Profile's ▶ for a tone: heard even with the sound off. */
export function previewTone(tone: TimerTone, volume: number): void {
  signal({ ...alarmOptions(null), vibration: false, volume }, [], TONES[tone].play)
}

/** Profile's ▶ for a countdown: "3, 2, 1" a second apart, then the start. */
export function previewTick(tick: TimerTick, volume: number): void {
  const { tick: step, go } = TICKS[tick]
  signal({ ...alarmOptions(null), vibration: false, volume }, [], (s) => {
    for (const at of [0, 1, 2]) step(shifted(s, at))
    go(shifted(s, 3))
  })
}

/** The same synth, every sound starting later. */
function shifted(synth: Synth, by: number): Synth {
  return {
    note: note => synth.note({ ...note, at: (note.at ?? 0) + by }),
    knock: (at, frequency, level) => synth.knock(at + by, frequency, level),
  }
}

function signal(options: AlarmOptions, pattern: number[], sound: Sound): void {
  if (options.vibration && pattern.length > 0 && typeof navigator.vibrate === 'function') {
    navigator.vibrate(pattern)
  }
  if (options.sound && options.volume > 0 && typeof AudioContext === 'function') {
    try {
      sound(synth(new AudioContext(), (options.volume / 100) * MAX_GAIN))
    }
    catch {
      // Audio is refused on a page that was never touched
    }
  }
}

function synth(audio: AudioContext, gain: number): Synth {
  // A moment ahead, so the first note's attack is not cut
  const start = audio.currentTime + 0.02

  function note({ at = 0, frequency, length, type = 'sine', level = 1, attack = 0.008, partials = PURE, lowpass, glide }: Note): void {
    const t0 = start + at
    const out = audio.createGain()
    out.gain.value = gain * level
    if (lowpass === undefined) out.connect(audio.destination)
    else {
      const filter = audio.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = lowpass
      out.connect(filter).connect(audio.destination)
    }
    for (const partial of partials) {
      const tone = audio.createOscillator()
      const envelope = audio.createGain()
      const end = t0 + length * (partial.decay ?? 1)
      tone.type = type
      tone.frequency.setValueAtTime(frequency * partial.ratio, t0)
      if (glide !== undefined) tone.frequency.exponentialRampToValueAtTime(glide * partial.ratio, t0 + length * 0.6)
      // Up from silence, then down to it: no click at either end
      envelope.gain.setValueAtTime(0.0001, t0)
      envelope.gain.linearRampToValueAtTime(partial.level, t0 + attack)
      envelope.gain.exponentialRampToValueAtTime(0.0001, end)
      tone.connect(envelope).connect(out)
      tone.start(t0)
      tone.stop(end + 0.05)
    }
  }

  // A burst of noise through a band-pass filter, over a short pitched body:
  // a wood block
  function knock(at: number, frequency: number, level = 1): void {
    const samples = Math.ceil(audio.sampleRate * 0.06)
    const buffer = audio.createBuffer(1, samples, audio.sampleRate)
    const data = buffer.getChannelData(0)
    for (let index = 0; index < samples; index++) data[index] = (Math.random() * 2 - 1) * (1 - index / samples) ** 4
    const noise = audio.createBufferSource()
    noise.buffer = buffer
    const filter = audio.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    filter.Q.value = 6
    const out = audio.createGain()
    out.gain.value = gain * level * 3.2
    noise.connect(filter).connect(out).connect(audio.destination)
    noise.start(start + at)
    note({ at, frequency: frequency / 2, length: 0.09, level: 0.5 * level, attack: 0.002 })
  }

  return { note, knock }
}
