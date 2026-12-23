import { act, renderHook } from '@testing-library/react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { canInstall, listenForInstallPrompt, manualInstall, promptInstall, resetInstallState, useInstallState, type InstallState } from './install-app'

const IPHONE_SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1'
const IPHONE_CHROME = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1'
const MAC_SAFARI = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15'
const ANDROID_FIREFOX = 'Mozilla/5.0 (Android 15; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0'
const ANDROID_CHROME = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
const DESKTOP_FIREFOX = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0'

describe('manualInstall', () => {
  it.each([
    ['Safari on an iPhone', IPHONE_SAFARI, 0, 'ios'],
    ['Chrome on an iPhone, Safari underneath', IPHONE_CHROME, 5, 'ios'],
    ['an iPad, which says it is a Mac', MAC_SAFARI, 5, 'ios'],
    ['Firefox on Android', ANDROID_FIREFOX, 5, 'firefox'],
  ])('gives the menu steps for %s', (_, userAgent, touchPoints, way) => {
    expect(manualInstall(userAgent, touchPoints)).toBe(way)
  })

  it.each([
    ['Chrome on Android, which has its own window', ANDROID_CHROME, 5],
    ['Safari on a Mac', MAC_SAFARI, 0],
    ['Firefox on a computer', DESKTOP_FIREFOX, 0],
  ])('gives none for %s', (_, userAgent, touchPoints) => {
    expect(manualInstall(userAgent, touchPoints)).toBeNull()
  })
})

describe('canInstall', () => {
  const none: InstallState = { installed: false, promptReady: false, manual: null }

  it('needs the browser\'s window or menu steps, and the app not installed', () => {
    expect(canInstall(none)).toBe(false)
    expect(canInstall({ ...none, promptReady: true })).toBe(true)
    expect(canInstall({ ...none, manual: 'ios' })).toBe(true)
    expect(canInstall({ ...none, manual: 'ios', installed: true })).toBe(false)
  })
})

describe('promptInstall', () => {
  beforeAll(() => {
    listenForInstallPrompt()
  })

  beforeEach(() => {
    resetInstallState()
  })

  /** Chromium's event, answered with `outcome`. */
  function offer(outcome: 'accepted' | 'dismissed') {
    const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: vi.fn(async () => {}),
      userChoice: Promise.resolve({ outcome }),
    })
    window.dispatchEvent(event)
    return event
  }

  it('has nothing to open before the browser offers', () => {
    expect(promptInstall()).toBe(false)
  })

  it('opens the browser\'s window once, and keeps its banner away', () => {
    const event = offer('dismissed')

    expect(event.defaultPrevented).toBe(true)
    expect(promptInstall()).toBe(true)
    expect(event.prompt).toHaveBeenCalledOnce()
    expect(promptInstall()).toBe(false)
  })

  it('counts the app installed once the person accepts', async () => {
    const { result } = renderHook(() => useInstallState())
    act(() => {
      offer('accepted')
    })

    await act(async () => {
      promptInstall()
    })

    expect(result.current.installed).toBe(true)
  })
})
