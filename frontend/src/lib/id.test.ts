import { describe, expect, it } from 'vitest'
import { newId, randomUuid } from './id'

describe('newId', () => {
  /** A version 4 UUID, its version and variant bits included. */
  const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

  it('builds a version 4 UUID by hand, different every time', () => {
    const ids = Array.from({ length: 50 }, () => randomUuid())

    for (const id of ids) expect(id).toMatch(UUID_V4)
    expect(new Set(ids).size).toBe(50)
  })

  it('still works where the browser gives no crypto.randomUUID (a page on plain http, not localhost)', () => {
    // As a phone's browser does on http://192.168.…; defineProperty because
    // crypto's own properties cannot be assigned
    const original = crypto.randomUUID
    Object.defineProperty(crypto, 'randomUUID', { value: undefined, configurable: true })
    try {
      expect(newId()).toMatch(UUID_V4)
    }
    finally {
      Object.defineProperty(crypto, 'randomUUID', { value: original, configurable: true })
    }
  })
})
