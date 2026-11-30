import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { choose } from '@/test/select-helpers'
import { AppSelect } from './AppSelect'

const MUSCLES = [
  { value: '', label: 'All muscles' },
  { value: 'chest', label: 'Chest' },
  { value: 'back', label: 'Back' },
]

/** The select with its value kept, as a page keeps it; `changed` sees each choice. */
function Muscles({ changed }: { changed: (value: string) => void }) {
  const [value, setValue] = useState('')
  return (
    <AppSelect
      label="Muscle group"
      value={value}
      onValueChange={(next) => {
        setValue(next)
        changed(next)
      }}
      options={MUSCLES}
    />
  )
}

/** A touch screen, as a phone reports it. */
function touchScreen() {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(pointer: coarse)', addEventListener: () => {}, removeEventListener: () => {} }))
}

describe('AppSelect', () => {
  it('opens the app\'s list with a mouse, "none" among its options', async () => {
    const changed = vi.fn()
    render(<Muscles changed={changed} />)

    const select = screen.getByRole('combobox', { name: 'Muscle group' })
    expect(select.tagName).toBe('BUTTON')
    expect(select).toHaveTextContent('All muscles')

    await choose(userEvent, select, 'Chest')
    expect(select).toHaveTextContent('Chest')
    await choose(userEvent, select, 'All muscles')
    expect(changed.mock.calls).toEqual([['chest'], ['']])
  })

  it('is the native select on a touch screen, for the phone\'s own picker', async () => {
    touchScreen()
    const changed = vi.fn()
    render(<Muscles changed={changed} />)

    const select = screen.getByRole('combobox', { name: 'Muscle group' })
    expect(select.tagName).toBe('SELECT')
    await userEvent.selectOptions(select, 'back')
    await userEvent.selectOptions(select, '')
    expect(changed.mock.calls).toEqual([['back'], ['']])
  })

  it('says what to do while nothing is chosen', () => {
    render(<AppSelect label="Move to day" value="" placeholder="Choose a day" onValueChange={() => {}} options={[{ value: '1', label: 'Day B' }]} />)
    expect(screen.getByRole('combobox', { name: 'Move to day' })).toHaveTextContent('Choose a day')
  })

  it('says what to do while nothing is chosen on a touch screen too', () => {
    touchScreen()
    render(<AppSelect label="Move to day" value="" placeholder="Choose a day" onValueChange={() => {}} options={[{ value: '1', label: 'Day B' }]} />)
    expect(screen.getByRole('option', { name: 'Choose a day' })).toBeDisabled()
    expect(screen.getByRole('combobox', { name: 'Move to day' })).toHaveValue('')
  })
})
