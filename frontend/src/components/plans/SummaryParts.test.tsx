import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SummaryParts } from './SummaryParts'

describe('SummaryParts', () => {
  it('keeps each part on one line with the dot after it, and the text as it was', () => {
    const { container } = render(<p><SummaryParts text="3 × 8–10 · 40 kg · 90 sec" /></p>)

    const parts = [...container.querySelectorAll('span')]
    expect(parts.map(part => part.textContent)).toEqual(['3 × 8–10 ·', '40 kg ·', '90 sec'])
    expect(parts.every(part => part.classList.contains('whitespace-nowrap'))).toBe(true)
    expect(container.textContent).toBe('3 × 8–10 · 40 kg · 90 sec')
  })

  it('leaves a line of one part whole', () => {
    const { container } = render(<p><SummaryParts text="90 sec" /></p>)

    expect(container.querySelectorAll('span')).toHaveLength(1)
    expect(container.textContent).toBe('90 sec')
  })
})
