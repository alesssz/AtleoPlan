/*
 * Web Audio for tests: jsdom has none. fakeAudio() stands an AudioContext in
 * for the real one and records what would be heard.
 */
import { vi } from 'vitest'

/** One oscillator or noise burst started: its pitch (0 for noise) and the gain it reaches the speaker with. */
export interface PlayedTone {
  frequency: number
  gain: number
}

/**
 * An AudioParam: a value, and the automation the app calls. A linear ramp is
 * an envelope's rise, so its value is the note's peak; the decay after it
 * does not count.
 */
function param(value: number) {
  return {
    value,
    setValueAtTime(next: number) {
      this.value = next
    },
    linearRampToValueAtTime(next: number) {
      this.value = next
    },
    exponentialRampToValueAtTime() {},
  }
}

/** Records into `played`; `contexts()` counts the AudioContexts made, one per sound. */
export function fakeAudio(): { played: PlayedTone[], contexts: () => number } {
  const played: PlayedTone[] = []
  let contexts = 0

  class FakeNode {
    next: FakeNode | null = null
    gain = param(1)
    frequency = param(0)
    Q = param(0)
    type = ''
    buffer: unknown = null

    connect(node: FakeNode) {
      this.next = node
      return node
    }

    start() {
      let gain = 1
      for (let node = this.next; node; node = node.next) gain *= node.gain.value
      played.push({ frequency: this.frequency.value, gain: Math.round(gain * 10_000) / 10_000 })
    }

    stop() {}
  }

  vi.stubGlobal('AudioContext', class {
    currentTime = 0
    sampleRate = 8000
    destination = new FakeNode()

    constructor() {
      contexts += 1
    }

    createGain() {
      return new FakeNode()
    }

    createOscillator() {
      return new FakeNode()
    }

    createBiquadFilter() {
      return new FakeNode()
    }

    createBufferSource() {
      return new FakeNode()
    }

    createBuffer(_channels: number, length: number) {
      return { getChannelData: () => new Float32Array(length) }
    }
  })
  return { played, contexts: () => contexts }
}
