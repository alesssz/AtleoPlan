import { describe, expect, it } from 'vitest'
import { parseDecimal, parseWhole, toKilograms, weightIn } from './units'

describe('reading what is typed', () => {
  it('reads decimals with a dot or a comma', () => {
    expect(parseDecimal('82,5')).toBe(82.5)
    expect(parseDecimal('82.5')).toBe(82.5)
    expect(parseDecimal('')).toBeNull()
    expect(parseDecimal('1e3')).toBeNaN()
  })

  it('reads whole numbers only', () => {
    expect(parseWhole(' 90 ')).toBe(90)
    expect(parseWhole('')).toBeNull()
    expect(parseWhole('9.5')).toBeNaN()
  })
})

describe('weights', () => {
  it('turns pounds into kilograms to the gram, and back', () => {
    expect(toKilograms(135, 'lb')).toBe(61.235)
    expect(toKilograms(82.5, 'kg')).toBe(82.5)
    expect(weightIn(80, 'lb')).toBeCloseTo(176.37, 2)
    expect(weightIn(80, 'kg')).toBe(80)
  })
})
