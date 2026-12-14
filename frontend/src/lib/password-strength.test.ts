/*
 * The real zxcvbn-ts with its dictionaries: the packs load and merge, and the
 * warnings come in the language asked for.
 */
import { describe, expect, it } from 'vitest'
import { checkStrength } from './password-strength'

describe('checkStrength', () => {
  it('knows a common password that meets every rule, and warns in the user\'s language', async () => {
    const result = await checkStrength('Password1!', 'it', [])

    expect(result.score).toBeLessThanOrEqual(1)
    expect(result.warning).toMatch(/password/i)
    expect(result.warning).not.toBe((await checkStrength('Password1!', 'en', [])).warning)
  })

  it('counts the account\'s name as known', async () => {
    const plain = await checkStrength('Quercetti-Vale-7', 'it', [])
    const named = await checkStrength('Quercetti-Vale-7', 'it', ['Vale Quercetti'])

    expect(named.score).toBeLessThan(plain.score)
  })

  it('finds a long random password strong', async () => {
    expect((await checkStrength('tq7!Vz-mKe9#pLw2', 'de', [])).score).toBe(4)
  })
}, 30_000)
