/*
 * The password rules as the backend has them: Laravel's character classes,
 * lengths in characters, and the account's words.
 */
import { describe, expect, it } from 'vitest'
import { accountWords, holdsAccountWord, isTooLong, PASSWORD_RULES } from './password-rules'

describe('PASSWORD_RULES', () => {
  it('counts characters, not UTF-16 units', () => {
    expect(PASSWORD_RULES.length('Aa1-😀😀😀😀😀')).toBe(false)
    expect(PASSWORD_RULES.length('Aa1-😀😀😀😀😀😀')).toBe(true)
    expect(isTooLong('😀'.repeat(64))).toBe(false)
    expect(isTooLong('😀'.repeat(65))).toBe(true)
  })

  it('takes accented letters as letters, and a space as a symbol', () => {
    expect(PASSWORD_RULES.cases('città È')).toBe(true)
    expect(PASSWORD_RULES.symbol('due parole')).toBe(true)
    expect(PASSWORD_RULES.symbol('dueparole')).toBe(false)
    expect(PASSWORD_RULES.number('٣')).toBe(true)
  })
})

describe('the account\'s words', () => {
  it('are the name\'s and the address\'s, before the @, from four characters', () => {
    expect(accountWords(['Anna Li', 'anna.rossi+gym@example.com'])).toEqual(['anna', 'rossi'])
  })

  it('are found in any case', () => {
    expect(holdsAccountWord('My-ROSSI-2026', ['Anna Rossi', 'ann@example.com'])).toBe(true)
    expect(holdsAccountWord('Ann-Li-example-1', ['Ann Li', 'ann@example.com'])).toBe(false)
  })
})
