import { describe, expect, it } from 'vitest'
import { twoSpan, twoThenThreeSpan } from './last-row'

describe('twoThenThreeSpan', () => {
  it('lets the last row share the whole width at three across', () => {
    // 14 cards: four full rows, then two cards of half a row each
    expect(twoThenThreeSpan(0, 14)).toContain('@4xl:col-span-2')
    expect(twoThenThreeSpan(12, 14)).toContain('@4xl:col-span-3')
    expect(twoThenThreeSpan(13, 14)).toContain('@4xl:col-span-3')
    // 13 cards: the last one alone, the whole row
    expect(twoThenThreeSpan(12, 13)).toContain('@4xl:col-span-6')
    expect(twoThenThreeSpan(11, 12)).toContain('@4xl:col-span-2')
  })

  it('gives an odd last card the whole row at two across', () => {
    expect(twoThenThreeSpan(12, 13)).toContain('@2xl:col-span-2')
    expect(twoThenThreeSpan(13, 14)).toContain('@2xl:col-span-1')
  })
})

describe('twoSpan', () => {
  it('gives an odd last card the whole row', () => {
    expect(twoSpan(4, 5)).toBe('@2xl:col-span-2')
    expect(twoSpan(3, 5)).toBe('')
    expect(twoSpan(3, 4)).toBe('')
  })
})
