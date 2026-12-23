/*
 * Whether the main pointer is a finger: a phone or a tablet, not a computer
 * with a touch screen and a mouse. Follows a change, such as a tablet docked
 * to a keyboard with a trackpad.
 */
import { useSyncExternalStore } from 'react'

const COARSE = '(pointer: coarse)'

function subscribe(onChange: () => void) {
  if (typeof window.matchMedia !== 'function') return () => {}
  const query = window.matchMedia(COARSE)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

// jsdom has no matchMedia: tests see a mouse unless they stub it
function touchScreen() {
  return typeof window.matchMedia === 'function' && window.matchMedia(COARSE).matches
}

export function useTouchScreen(): boolean {
  return useSyncExternalStore(subscribe, touchScreen, () => false)
}
