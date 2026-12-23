/*
 * Installing the app on the phone or the computer, offered on Profile and, on
 * touch screens, once on Home.
 *
 * Chromium browsers (Chrome, Edge, Samsung Internet) fire
 * `beforeinstallprompt` early, once per page load and only to listeners
 * already in place, so it is caught at start-up and kept until a tap. Its
 * default is prevented: the browser's own banner would cover workout mode's
 * buttons, and the browser's menu still offers to install. Apple's browsers
 * and Firefox on Android fire nothing: they install from their own menus,
 * whose steps the app shows.
 */
import { useSyncExternalStore } from 'react'

/** Not in TypeScript's DOM types: Chromium only. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

/** A browser that installs from its own menu only: whose steps to show. */
export type ManualInstall = 'ios' | 'firefox'

export interface InstallState {
  /** The page runs as the installed app, or the app was just installed from it. */
  installed: boolean
  /** The browser handed over its install window, not used yet. */
  promptReady: boolean
  /** A browser that installs from its own menu: the steps to show. */
  manual: ManualInstall | null
}

const INSTALLED_DISPLAY = '(display-mode: standalone)'

/**
 * The menu steps this browser needs, or null where the page gets the
 * browser's own window, or nothing at all (Safari or Firefox on a computer).
 * Every browser on an iPhone or an iPad is Safari underneath, and since iOS
 * 16.4 each adds to the Home Screen from its Share menu; an iPad says it is a
 * Mac, and is told apart by its touch screen.
 */
export function manualInstall(userAgent: string, maxTouchPoints: number): ManualInstall | null {
  const apple = /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)
  if (apple) return 'ios'
  if (/Android/.test(userAgent) && /Firefox\//.test(userAgent)) return 'firefox'
  return null
}

/**
 * Opened as the installed app: the manifest's display mode, or Safari's own
 * flag for a page opened from the Home Screen.
 */
function runsInstalled(): boolean {
  return (typeof window.matchMedia === 'function' && window.matchMedia(INSTALLED_DISPLAY).matches)
    || (navigator as { standalone?: boolean }).standalone === true
}

/**
 * The browser's install window. Outside the state: an event is no value to
 * compare. It works once; after it the browser fires a new one at a later
 * visit, while the app is still not installed.
 */
let deferred: BeforeInstallPromptEvent | null = null
let state: InstallState = { installed: false, promptReady: false, manual: null }
const listeners = new Set<() => void>()

/** A new object at each change, as useSyncExternalStore compares them. */
function update(change: Partial<InstallState>) {
  state = { ...state, ...change }
  for (const listener of listeners) listener()
}

function markInstalled() {
  deferred = null
  update({ installed: true, promptReady: false })
}

/** Called once by main.tsx, before the app renders: the event may come at once. */
export function listenForInstallPrompt() {
  update({ installed: runsInstalled(), manual: manualInstall(navigator.userAgent, navigator.maxTouchPoints) })
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferred = event as BeforeInstallPromptEvent
    update({ promptReady: true })
  })
  window.addEventListener('appinstalled', markInstalled)
  if (typeof window.matchMedia === 'function') {
    window.matchMedia(INSTALLED_DISPLAY).addEventListener('change', (event) => {
      if (event.matches) markInstalled()
    })
  }
}

/** Whether a tap can install, or show how: not installed, and a window or steps to give. */
export function canInstall({ installed, promptReady, manual }: InstallState): boolean {
  return !installed && (promptReady || manual !== null)
}

/**
 * Opens the browser's install window. Called straight from a tap: Chromium
 * opens it only during one, so nothing is awaited before prompt().
 * @returns false when there is no window to open: the steps are the caller's
 */
export function promptInstall(): boolean {
  const event = deferred
  if (!event) return false
  deferred = null
  update({ promptReady: false })
  void event.prompt()
    .then(() => event.userChoice)
    .then(({ outcome }) => {
      if (outcome === 'accepted') update({ installed: true })
    })
    // Refused by the browser (shown already, or gone): nothing installed
    .catch(() => {})
  return true
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useInstallState(): InstallState {
  return useSyncExternalStore(subscribe, () => state)
}

/**
 * For tests: a page just loaded, nothing caught yet, as in a browser that
 * cannot install unless `start` says otherwise.
 */
export function resetInstallState(start: Partial<Pick<InstallState, 'installed' | 'manual'>> = {}) {
  deferred = null
  state = { installed: false, promptReady: false, manual: null, ...start }
}
