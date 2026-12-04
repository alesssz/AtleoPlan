import { describe, expect, it } from 'vitest'
import { folded, matchesSearch } from './folded'

describe('folded', () => {
  it('drops case and accents', () => {
    expect(folded('Pança')).toBe('panca')
  })
})

describe('matchesSearch', () => {
  const squat = { name: 'Squat con bilanciere', aliases: ['Back squat'] }

  it('finds by a part of the name, whatever the case and the accents', () => {
    expect(matchesSearch(squat, '  BILANCIÈRE ')).toBe(true)
  })

  it('finds by another name', () => {
    expect(matchesSearch(squat, 'back')).toBe(true)
  })

  it('finds every exercise with an empty search', () => {
    expect(matchesSearch(squat, '')).toBe(true)
  })

  it('leaves out the others', () => {
    expect(matchesSearch(squat, 'panca')).toBe(false)
  })
})
