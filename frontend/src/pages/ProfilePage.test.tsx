/*
 * With the real guards, so signing out really ends on the sign-in form.
 */
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { storeActiveSession } from '@/components/workout/session-storage'
import { startFreeSession } from '@/components/workout/workout-session'
import { loadPendingPreferences } from '@/lib/pending-preferences'
import { fakeApi, passwordsOff, renderRoutes, signedInAs, testUser, visitor, type FakeAnswer } from '@/test/auth-helpers'
import { fakeAudio } from '@/test/audio-helpers'
import { choose } from '@/test/select-helpers'
import { RequireAuth } from '@/routes/RequireAuth'
import { RequireGuest } from '@/routes/RequireGuest'
import { ProfilePage } from './ProfilePage'

/** The same shape as src/router.tsx, with plain text for the sign-in form. */
const routes = [
  { element: <RequireGuest />, children: [{ path: 'login', element: <p>the sign-in form</p> }] },
  { element: <RequireAuth />, children: [{ path: 'profile', element: <ProfilePage /> }] },
]

/** The server's health, which the About tab reads. */
const health = { status: 200, body: { status: 'ok' } }

/**
 * Every body sent to PATCH /api/user/preferences, in order.
 */
function preferencesSent(fake: ReturnType<typeof fakeApi>): unknown[] {
  return fake.mock.calls
    .filter(([path, init]) => path === '/api/user/preferences' && init?.method === 'PATCH')
    .map(([, init]) => JSON.parse(String(init?.body)) as unknown)
}

describe('ProfilePage', () => {
  it('shows who is signed in', async () => {
    fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/health': { status: 200, body: { status: 'ok' } } })
    renderRoutes(routes, '/profile')

    expect(await screen.findByText('Ann')).toBeInTheDocument()
    expect(screen.getByText('ann@example.com')).toBeInTheDocument()
  })

  it('opens on the Workout tab, and keeps the tab chosen in the address', async () => {
    fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/health': health })
    const { router } = renderRoutes(routes, '/profile')
    const user = userEvent.setup()

    const tabs = await screen.findByRole('tablist', { name: 'Preferences' })
    expect(within(tabs).getAllByRole('tab').map(tab => tab.textContent)).toEqual(['Workout', 'App', 'Account', 'About'])
    expect(within(tabs).getByRole('tab', { name: 'Workout' })).toHaveAttribute('aria-selected', 'true')
    // In short titled groups, each a region
    const workout = screen.getByRole('tabpanel', { name: 'Workout' })
    expect(within(workout).getAllByRole('region').map(group => group.getAttribute('aria-labelledby') && document.getElementById(group.getAttribute('aria-labelledby')!)?.textContent)).toEqual(['Weights', 'Timers', 'Sound and vibration', 'Plans'])
    expect(within(workout).getByRole('region', { name: 'Weights' })).toContainElement(screen.getByRole('combobox', { name: 'Weight step' }))
    expect(within(workout).getByRole('region', { name: 'Timers' })).toContainElement(screen.getByRole('combobox', { name: 'Countdown' }))
    expect(within(workout).getByRole('region', { name: 'Sound and vibration' })).toContainElement(screen.getByRole('switch', { name: 'Vibration' }))
    // The other tabs are not drawn until opened
    expect(screen.queryByRole('combobox', { name: 'Language' })).not.toBeInTheDocument()

    await user.click(within(tabs).getByRole('tab', { name: 'App' }))
    const display = within(screen.getByRole('tabpanel', { name: 'App' })).getByRole('region', { name: 'Display' })
    expect(display).toContainElement(screen.getByRole('combobox', { name: 'Language' }))
    expect(display).toContainElement(screen.getByRole('combobox', { name: 'Theme' }))
    expect(router.state.location.search).toBe('?tab=app')

    // Back to Workout: the address loses the tab, the default
    await user.click(within(tabs).getByRole('tab', { name: 'Workout' }))
    expect(router.state.location.search).toBe('')
  })

  describe('the Account tab', () => {
    it('says that Google is linked and a password is set', async () => {
      fakeApi({ 'GET /api/user': signedInAs({ ...testUser, google: true }), 'GET /api/health': health })
      renderRoutes(routes, '/profile?tab=account')

      const signIn = await screen.findByRole('region', { name: 'Sign-in' })
      expect(signIn).toHaveTextContent('Its password stays with Google')
      expect(signIn).toHaveTextContent('Linked')
      expect(signIn).toHaveTextContent('You can sign in with your email and your AtleoPlan password.')
      expect(within(signIn).queryByRole('button')).not.toBeInTheDocument()
    })

    it('emails an account made with Google the link to choose a password', async () => {
      const fake = fakeApi({ 'GET /api/user': signedInAs({ ...testUser, google: true, has_password: false }), 'GET /api/health': health })
      renderRoutes(routes, '/profile?tab=account')

      await userEvent.click(await screen.findByRole('button', { name: 'Send the link' }))

      expect(await screen.findByText(/Sent to ann@example.com/)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Send it again' })).toBeInTheDocument()
      expect(fake.mock.calls.some(([path, init]) => path === '/api/user/password-link' && init?.method === 'POST')).toBe(true)
    })

    it('leaves the password out for an account made with Google, where the server offers none', async () => {
      fakeApi({
        'GET /api/user': signedInAs({ ...testUser, google: true, has_password: false }),
        'GET /api/auth/options': passwordsOff,
        'GET /api/health': health,
      })
      renderRoutes(routes, '/profile?tab=account')

      const signIn = await screen.findByRole('region', { name: 'Sign-in' })
      expect(signIn).toHaveTextContent('Linked')
      expect(signIn).not.toHaveTextContent('AtleoPlan password')
      expect(within(signIn).queryByRole('button')).not.toBeInTheDocument()
    })

    it('says to wait when a link went out a moment ago', async () => {
      fakeApi({
        'GET /api/user': signedInAs({ ...testUser, has_password: false }),
        'GET /api/health': health,
        'POST /api/user/password-link': { status: 429, body: { message: 'Please wait before retrying.' } },
      })
      renderRoutes(routes, '/profile?tab=account')

      expect(await screen.findByRole('region', { name: 'Sign-in' })).toHaveTextContent('Not linked')
      await userEvent.click(await screen.findByRole('button', { name: 'Send the link' }))

      expect(await screen.findByRole('alert')).toHaveTextContent('A link went out a moment ago')
    })
  })

  it('opens the tab in the address, and Workout for an unknown one', async () => {
    fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/health': health })
    renderRoutes(routes, '/profile?tab=about')

    expect(await screen.findByRole('tab', { name: 'About' })).toHaveAttribute('aria-selected', 'true')
    expect(within(screen.getByRole('tabpanel', { name: 'About' })).getByRole('region', { name: 'Server' })).toHaveTextContent('Status')
    cleanup()

    fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/health': health })
    renderRoutes(routes, '/profile?tab=nonsense')
    expect(await screen.findByRole('tab', { name: 'Workout' })).toHaveAttribute('aria-selected', 'true')
  })

  it('links an admin to the admin panel, in a new tab', async () => {
    fakeApi({ 'GET /api/user': signedInAs({ ...testUser, is_admin: true, admin_url: 'http://localhost:8500/admin' }), 'GET /api/health': health })
    renderRoutes(routes, '/profile?tab=about')

    const card = await screen.findByRole('region', { name: 'Administration' })
    const link = within(card).getByRole('link', { name: 'Open' })
    expect(link).toHaveAttribute('href', 'http://localhost:8500/admin')
    expect(link).toHaveAttribute('target', '_blank')
  })

  it('shows no admin panel to anyone else', async () => {
    fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/health': health })
    renderRoutes(routes, '/profile?tab=about')

    expect(await screen.findByRole('tabpanel', { name: 'About' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Administration' })).not.toBeInTheDocument()
  })

  it('signs out and goes to the sign-in form', async () => {
    // GET /api/user must answer 401 after logout, as the real server does:
    // the sign-in page reads the user again when it mounts, and a user still
    // signed in would send it back to Profile
    let signedOut = false
    const fake = fakeApi({
      'GET /api/user': () => (signedOut ? visitor : signedInAs()),
      'GET /api/health': health,
      'POST /api/auth/logout': () => {
        signedOut = true
        return { status: 204 }
      },
    })
    const { router } = renderRoutes(routes, '/profile')

    await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }))

    expect(await screen.findByText('the sign-in form')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    expect(fake.mock.calls.some(([path, init]) => path === '/api/auth/logout' && init?.method === 'POST')).toBe(true)
  })

  it('goes to the sign-in form even if the session had already ended', async () => {
    // Logout answers 401, and so does GET /api/user after it
    let signedOut = false
    fakeApi({
      'GET /api/user': () => (signedOut ? visitor : signedInAs()),
      'GET /api/health': health,
      'POST /api/auth/logout': () => {
        signedOut = true
        return visitor
      },
    })
    renderRoutes(routes, '/profile')

    await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }))

    expect(await screen.findByText('the sign-in form')).toBeInTheDocument()
  })

  it('saves each workout preference at once, one field per request', async () => {
    // GET /api/user answers with every preference sent so far: the user is
    // read again after the last change, and stale values would show again
    const fake = fakeApi({
      'GET /api/user': () => signedInAs(Object.assign({ ...testUser }, ...preferencesSent(fake))),
      'GET /api/health': health,
      'PATCH /api/user/preferences': { status: 204 },
    })
    renderRoutes(routes, '/profile')
    const user = userEvent.setup()

    const card = await screen.findByRole('tabpanel', { name: 'Workout' })
    expect(within(card).getByRole('combobox', { name: 'Weight unit' })).toHaveTextContent('Kilograms (kg)')
    expect(within(card).getByRole('combobox', { name: 'Default rest' })).toHaveTextContent('90 sec')
    expect(within(card).getByRole('combobox', { name: 'Weight step' })).toHaveTextContent('2.5 kg')
    expect(within(card).getByRole('combobox', { name: 'Countdown' })).toHaveTextContent('5 sec')

    await user.click(within(card).getByRole('combobox', { name: 'Default rest' }))
    await user.click(await screen.findByRole('option', { name: '2 min' }))
    await user.click(within(card).getByRole('combobox', { name: 'Countdown' }))
    await user.click(await screen.findByRole('option', { name: '10 sec' }))
    await user.click(within(card).getByRole('combobox', { name: 'Weight step' }))
    await user.click(await screen.findByRole('option', { name: '1.25 kg' }))
    const sound = within(card).getByRole('switch', { name: 'Sound' })
    expect(sound).toHaveAttribute('aria-checked', 'true')
    await user.click(sound)
    // waitFor: the cached user changes after an `await` in the hook
    await waitFor(() => expect(sound).toHaveAttribute('aria-checked', 'false'))
    expect(within(card).getByRole('combobox', { name: 'Default rest' })).toHaveTextContent('2 min')
    const rpe = within(card).getByRole('switch', { name: 'RPE in plans' })
    expect(rpe).toHaveAttribute('aria-checked', 'false')
    await user.click(rpe)
    await waitFor(() => expect(rpe).toHaveAttribute('aria-checked', 'true'))

    expect(preferencesSent(fake)).toEqual([{ default_rest_seconds: 120 }, { countdown_seconds: 10 }, { weight_step: '1.25' }, { timer_sound: false }, { show_rpe: true }])
  })

  it('chooses the end of a rest\'s sound, the countdown\'s and the volume, playing them, and greys them out with the sound off', async () => {
    const { contexts } = fakeAudio()
    const fake = fakeApi({
      'GET /api/user': () => signedInAs(Object.assign({ ...testUser }, ...preferencesSent(fake))),
      'GET /api/health': health,
      'PATCH /api/user/preferences': { status: 204 },
    })
    renderRoutes(routes, '/profile')
    const user = userEvent.setup()
    const card = await screen.findByRole('tabpanel', { name: 'Workout' })

    // Each chosen and heard at once, then again with ▶
    await choose(user, within(card).getByRole('combobox', { name: 'End of rest' }), 'Tubular bell')
    expect(contexts()).toBe(1)
    await user.click(within(card).getByRole('button', { name: 'Play the sound' }))
    expect(contexts()).toBe(2)
    await choose(user, within(card).getByRole('combobox', { name: '3, 2, 1' }), 'Wood block')
    expect(contexts()).toBe(3)
    await user.click(within(card).getByRole('button', { name: 'Play 3, 2, 1' }))
    expect(contexts()).toBe(4)

    // The slider is saved once it rests, not at every step
    const volume = within(card).getByRole('slider', { name: 'Volume' })
    expect(volume).toHaveValue('50')
    fireEvent.change(volume, { target: { value: '70' } })
    fireEvent.change(volume, { target: { value: '80' } })
    await waitFor(() => expect(preferencesSent(fake)).toEqual([{ timer_tone: 'tubular_bell' }, { timer_tick: 'wood' }, { timer_volume: 80 }]))
    expect(volume).toHaveValue('80')

    await user.click(within(card).getByRole('switch', { name: 'Sound' }))
    await waitFor(() => expect(volume).toBeDisabled())
    expect(within(card).getByRole('combobox', { name: 'End of rest' })).toBeDisabled()
    expect(within(card).getByRole('button', { name: 'Play the sound' })).toBeDisabled()
    expect(within(card).getByRole('combobox', { name: '3, 2, 1' })).toBeDisabled()
  })

  it('keeps a preference changed with no network, after a reload too, and sends it when the network returns', async () => {
    let patchAnswer: FakeAnswer | 'network' = 'network'
    // The server never had the change: it answers with the account as it was
    const fake = fakeApi({
      'GET /api/user': signedInAs(),
      'GET /api/health': health,
      'PATCH /api/user/preferences': () => {
        if (patchAnswer === 'network') throw new TypeError('Failed to fetch')
        return patchAnswer
      },
    })
    renderRoutes(routes, '/profile')
    const user = userEvent.setup()

    const sound = within(await screen.findByRole('tabpanel', { name: 'Workout' })).getByRole('switch', { name: 'Sound' })
    await user.click(sound)
    await waitFor(() => expect(sound).toHaveAttribute('aria-checked', 'false'))

    // The app opened again, its cache gone: the server's value, and the change over it
    cleanup()
    renderRoutes(routes, '/profile')
    const again = within(await screen.findByRole('tabpanel', { name: 'Workout' })).getByRole('switch', { name: 'Sound' })
    expect(again).toHaveAttribute('aria-checked', 'false')

    patchAnswer = { status: 204 }
    window.dispatchEvent(new Event('online'))

    await waitFor(() => expect(preferencesSent(fake).at(-1)).toEqual({ timer_sound: false }))
    await waitFor(() => expect(loadPendingPreferences()).toEqual({}))
  })

  it('changes the unit with the step that suits it', async () => {
    const fake = fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/health': health, 'PATCH /api/user/preferences': { status: 204 } })
    renderRoutes(routes, '/profile')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('combobox', { name: 'Weight unit' }))
    await user.click(await screen.findByRole('option', { name: 'Pounds (lb)' }))

    // 2.5 kg becomes 5 lb, not 2.5 lb: one request with both
    expect(preferencesSent(fake)).toEqual([{ weight_unit: 'lb', weight_step: '5.00' }])
  })

  it('does not change the unit while a workout is in progress', async () => {
    storeActiveSession(startFreeSession(new Date()))
    fakeApi({ 'GET /api/user': signedInAs(), 'GET /api/health': health })
    renderRoutes(routes, '/profile')

    expect(await screen.findByRole('combobox', { name: 'Weight unit' })).toBeDisabled()
    expect(screen.getByText(/Finish the workout in progress first/)).toBeInTheDocument()
  })
})
