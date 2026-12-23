import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { listenForInstallPrompt, resetInstallState } from '@/lib/install-app'
import { InstallBanner } from './InstallBanner'
import { InstallRow } from './InstallRow'

/** Chromium's event, as it comes when the app can be installed. */
function offerInstall() {
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt: vi.fn(async () => {}),
    userChoice: Promise.resolve({ outcome: 'dismissed' as const }),
  })
  act(() => {
    window.dispatchEvent(event)
  })
  return event
}

/** A phone or a tablet: a finger, not a mouse. */
function touchScreen() {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(pointer: coarse)', addEventListener: () => {}, removeEventListener: () => {} }))
}

beforeAll(() => {
  listenForInstallPrompt()
})

beforeEach(() => {
  resetInstallState()
})

describe('InstallRow', () => {
  it('shows nothing where the browser cannot install the app', () => {
    const { container } = render(<InstallRow />)

    expect(container).toBeEmptyDOMElement()
  })

  it('opens the browser\'s window once it offers one', async () => {
    render(<InstallRow />)
    const event = offerInstall()

    expect(screen.getByRole('region', { name: 'This device' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Install' }))

    expect(event.prompt).toHaveBeenCalledOnce()
    // The event works once: the row goes until the browser offers again
    expect(screen.queryByRole('button', { name: 'Install' })).not.toBeInTheDocument()
  })

  it('goes once the app is installed', () => {
    render(<InstallRow />)
    offerInstall()

    act(() => {
      window.dispatchEvent(new Event('appinstalled'))
    })

    expect(screen.queryByRole('button', { name: 'Install' })).not.toBeInTheDocument()
  })

  it('shows the Share menu\'s steps on an iPhone', async () => {
    resetInstallState({ manual: 'ios' })
    render(<InstallRow />)

    await userEvent.click(screen.getByRole('button', { name: 'Install' }))

    const steps = screen.getByRole('dialog', { name: 'Install AtleoPlan' })
    expect(steps).toHaveTextContent('Tap Share: in the browser\'s bar, or in its ••• menu.')
    expect(steps).toHaveTextContent('Choose Add to Home Screen')
    expect(steps).toHaveTextContent('Open this page in Safari')
  })

  it('shows Firefox\'s menu steps on Android', async () => {
    resetInstallState({ manual: 'firefox' })
    render(<InstallRow />)

    await userEvent.click(screen.getByRole('button', { name: 'Install' }))

    const steps = screen.getByRole('dialog', { name: 'Install AtleoPlan' })
    expect(steps).toHaveTextContent('Choose Add app to Home screen (or Install).')
    expect(steps).not.toHaveTextContent('Safari')
  })

  it('shows nothing in the installed app', () => {
    resetInstallState({ manual: 'ios', installed: true })
    const { container } = render(<InstallRow />)

    expect(container).toBeEmptyDOMElement()
  })
})

describe('InstallBanner', () => {
  it('shows nothing with a mouse: a computer has room for the browser\'s bars', () => {
    resetInstallState({ manual: 'ios' })
    const { container } = render(<InstallBanner />)

    expect(container).toBeEmptyDOMElement()
  })

  it('invites to install on a touch screen, and installs from there', async () => {
    touchScreen()
    render(<InstallBanner />)
    const event = offerInstall()

    expect(screen.getByRole('region', { name: 'Install AtleoPlan' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Install' }))

    expect(event.prompt).toHaveBeenCalledOnce()
  })

  it('stays closed once closed, in this browser', async () => {
    touchScreen()
    resetInstallState({ manual: 'ios' })
    const { unmount } = render(<InstallBanner />)

    await userEvent.click(screen.getByRole('button', { name: 'Don\'t show again' }))
    expect(screen.queryByRole('region', { name: 'Install AtleoPlan' })).not.toBeInTheDocument()
    unmount()
    render(<InstallBanner />)

    expect(screen.queryByRole('region', { name: 'Install AtleoPlan' })).not.toBeInTheDocument()
  })

  it('shows nothing in the installed app', () => {
    touchScreen()
    resetInstallState({ manual: 'ios', installed: true })
    const { container } = render(<InstallBanner />)

    expect(container).toBeEmptyDOMElement()
  })
})
