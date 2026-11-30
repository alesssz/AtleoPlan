/*
 * AppSelect in tests. jsdom has no matchMedia, so a test meets the list a
 * mouse opens, not the native select: options exist only while it is open.
 */
import { screen } from '@testing-library/react'

/** Enough of user-event: its default export or a setup() instance. */
interface Clicker {
  click: (element: Element) => Promise<unknown>
  keyboard: (text: string) => Promise<unknown>
}

/** Picks an option as a mouse does: opens the list, clicks the option. */
export async function choose(user: Clicker, select: HTMLElement, option: string | RegExp) {
  await user.click(select)
  await user.click(await screen.findByRole('option', { name: option }))
}

/** The options' names, read by opening the list; Escape closes it again. */
export async function optionsOf(user: Clicker, select: HTMLElement): Promise<string[]> {
  await user.click(select)
  const names = (await screen.findAllByRole('option')).map(option => option.textContent ?? '')
  await user.keyboard('{Escape}')
  return names
}
