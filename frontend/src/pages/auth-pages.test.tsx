/*
 * The sign-in screens with the real guards and router, and a fake API.
 */
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Outlet } from 'react-router'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import i18n from '@/i18n'
import { fakeApi, passwordsOff, renderRoutes, sentBody, signedInAs, visitor, type FakeAnswer } from '@/test/auth-helpers'
import { RequireAuth } from '@/routes/RequireAuth'
import { RequireGuest } from '@/routes/RequireGuest'
import { RequirePasswords } from '@/routes/RequirePasswords'
import { ForgotPasswordPage } from './ForgotPasswordPage'
import { LoginPage } from './LoginPage'
import { RegisterPage } from './RegisterPage'
import { ResetPasswordPage } from './ResetPasswordPage'

// The real one downloads dictionaries of megabytes (lib/password-strength.test.ts)
vi.mock('@/lib/password-strength', () => ({
  checkStrength: vi.fn(async (password: string) => ({ score: password.length > 14 ? 4 : 1, warning: password.length > 14 ? null : 'This is a commonly used password.' })),
}))

/** The same shape as src/router.tsx, with plain text for the signed-in pages. */
const routes = [
  {
    element: <RequireGuest />,
    children: [
      { path: 'login', element: <LoginPage /> },
      {
        element: <RequirePasswords />,
        children: [
          { path: 'register', element: <RegisterPage /> },
          { path: 'forgot-password', element: <ForgotPasswordPage /> },
        ],
      },
    ],
  },
  { element: <RequirePasswords />, children: [{ path: 'reset-password', element: <ResetPasswordPage /> }] },
  {
    element: <RequireAuth />,
    children: [{
      element: <Outlet />,
      children: [
        { index: true, element: <p>home</p> },
        { path: 'plans', element: <p>the plans</p> },
      ],
    }],
  },
]

/** A fake GET /api/user that answers "nobody" until `signIn` is called. */
function fakeSession() {
  let current: FakeAnswer = visitor
  return {
    answer: () => current,
    signIn: () => {
      current = signedInAs()
    },
    signOut: () => {
      current = visitor
    },
  }
}

describe('LoginPage', () => {
  it('signs in and goes where the user was headed', async () => {
    const session = fakeSession()
    const fake = fakeApi({
      'GET /api/user': session.answer,
      'POST /api/auth/login': () => {
        session.signIn()
        return { status: 200, body: { two_factor: false } }
      },
    })
    const { router } = renderRoutes(routes, '/plans')

    await userEvent.type(await screen.findByLabelText('Email'), 'ann@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'secret-password')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('the plans')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/plans')
    // `remember` is always on: a phone at the gym stays signed in
    expect(sentBody(fake, '/api/auth/login')).toEqual({ email: 'ann@example.com', password: 'secret-password', remember: true })
  })

  it('checks the fields before sending anything', async () => {
    const fake = fakeApi({ 'GET /api/user': visitor })
    renderRoutes(routes, '/login')

    await userEvent.type(await screen.findByLabelText('Email'), 'not-an-email')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument()
    expect(screen.getByText('This field is required.')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
    expect(fake.mock.calls.some(([path]) => path === '/api/auth/login')).toBe(false)
  })

  it('shows the server\'s message under the field', async () => {
    fakeApi({
      'GET /api/user': visitor,
      'POST /api/auth/login': { status: 422, body: { message: 'Invalid', errors: { email: ['These credentials do not match our records.'] } } },
    })
    renderRoutes(routes, '/login')

    await userEvent.type(await screen.findByLabelText('Email'), 'ann@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'wrong-password')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('These credentials do not match our records.')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
  })

  it('says so when there is no connection', async () => {
    fakeApi({ 'GET /api/user': visitor, 'POST /api/auth/login': 'network' })
    renderRoutes(routes, '/login')

    await userEvent.type(await screen.findByLabelText('Email'), 'ann@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'a-password')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No connection to the server')
  })

  it('says so after too many attempts', async () => {
    fakeApi({ 'GET /api/user': visitor, 'POST /api/auth/login': { status: 429, body: { message: 'Too Many Attempts.' } } })
    renderRoutes(routes, '/login')

    await userEvent.type(await screen.findByLabelText('Email'), 'ann@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'a-password')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Too many attempts')
  })

  it('says the address is confirmed, coming from the email\'s link', async () => {
    fakeApi({ 'GET /api/user': visitor })
    renderRoutes(routes, '/login?verify=done')

    expect(await screen.findByText('Address confirmed. Sign in to start.')).toBeInTheDocument()
  })

  it('says when the email\'s link did not work', async () => {
    fakeApi({ 'GET /api/user': visitor })
    renderRoutes(routes, '/login?verify=failed')

    expect(await screen.findByRole('alert')).toHaveTextContent('This link has expired or doesn\'t work.')
  })

  it('shows the password on the eye, and hides it again', async () => {
    fakeApi({ 'GET /api/user': visitor })
    renderRoutes(routes, '/login')

    const password = await screen.findByLabelText('Password')
    expect(password).toHaveAttribute('type', 'password')

    await userEvent.click(screen.getByRole('button', { name: 'Show password' }))
    expect(password).toHaveAttribute('type', 'text')

    await userEvent.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(password).toHaveAttribute('type', 'password')
  })

  it('hides the password again when the form is sent, for the password manager', async () => {
    fakeApi({
      'GET /api/user': visitor,
      'POST /api/auth/login': { status: 422, body: { message: 'Invalid', errors: { email: ['These credentials do not match our records.'] } } },
    })
    renderRoutes(routes, '/login')

    await userEvent.type(await screen.findByLabelText('Email'), 'ann@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'Long-enough-pa55')
    await userEvent.click(screen.getByRole('button', { name: 'Show password' }))
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')
    expect(screen.getByRole('button', { name: 'Show password' })).toBeInTheDocument()
  })

  it('speaks the user\'s language', async () => {
    await i18n.changeLanguage('it')
    fakeApi({ 'GET /api/user': visitor })
    renderRoutes(routes, '/login')

    expect(await screen.findByRole('button', { name: 'Accedi' })).toBeInTheDocument()
  })
})

describe('RegisterPage', () => {
  async function fillIn(confirmation: string) {
    await userEvent.type(await screen.findByLabelText('Name'), 'Ann')
    await userEvent.type(screen.getByLabelText('Email'), 'ann@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'Long-enough-pa55')
    await userEvent.type(screen.getByLabelText('Repeat the password'), confirmation)
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }))
  }

  it('creates the account in the current language and says to check the inbox', async () => {
    await i18n.changeLanguage('es')
    const fake = fakeApi({
      'GET /api/user': visitor,
      'POST /api/auth/register': { status: 202 },
    })
    renderRoutes(routes, '/register')

    await userEvent.type(await screen.findByLabelText('Nombre'), 'Ann')
    await userEvent.type(screen.getByLabelText('Correo'), 'ann@example.com')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'Long-enough-pa55')
    await userEvent.type(screen.getByLabelText('Repite la contraseña'), 'Long-enough-pa55')
    await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(await screen.findByRole('heading', { name: 'Revisa tu correo' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Hemos enviado un correo a ann@example.com')
    expect(screen.getByRole('link', { name: 'Ir a iniciar sesión' })).toHaveAttribute('href', '/login')
    expect(sentBody(fake, '/api/auth/register')).toMatchObject({ name: 'Ann', email: 'ann@example.com', locale: 'es' })
    // Nobody is signed in: the user is not asked for again
    expect(fake.mock.calls.filter(([path]) => path === '/api/user')).toHaveLength(1)
  })

  it('goes back to the form as it was filled in, to correct the address', async () => {
    fakeApi({
      'GET /api/user': visitor,
      'POST /api/auth/register': { status: 202 },
    })
    renderRoutes(routes, '/register')

    await fillIn('Long-enough-pa55')
    await userEvent.click(await screen.findByRole('button', { name: 'Wrong address? Start again' }))

    expect(await screen.findByLabelText('Email')).toHaveValue('ann@example.com')
    expect(screen.getByLabelText('Name')).toHaveValue('Ann')
  })

  it('opens the rules while the password is typed, crosses them off and says how strong it is', async () => {
    fakeApi({ 'GET /api/user': visitor })
    renderRoutes(routes, '/register')

    // Away from the field, one line
    expect(await screen.findByText('At least 10 characters, with an uppercase and a lowercase letter, a number and a symbol.')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'The password needs' })).not.toBeInTheDocument()

    await userEvent.click(screen.getByLabelText('Password'))
    const rules = screen.getByRole('list', { name: 'The password needs' })
    expect(rules).toHaveTextContent('At least 10 characters, missing')
    expect(screen.getByText('Start typing')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(/At least 10 characters/)

    await userEvent.type(screen.getByLabelText('Password'), 'Password-1')
    expect(rules).toHaveTextContent('At least 10 characters, done')
    expect(rules).toHaveTextContent('An uppercase and a lowercase letter, done')
    expect(rules).toHaveTextContent('A number, done')
    expect(rules).toHaveTextContent('A symbol, such as ! ? - or a space, done')
    expect(await screen.findByText('Weak')).toBeInTheDocument()
    expect(screen.getByText(/This is a commonly used password/)).toBeInTheDocument()

    // The bar stays while the next answer is worked out
    await userEvent.type(screen.getByLabelText('Password'), '-')
    expect(screen.getByText('Weak')).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Password'), 'and-more')
    expect(await screen.findByText('Strong')).toBeInTheDocument()

    // The eye keeps the focus in the field, and the panel open
    await userEvent.click(screen.getAllByRole('button', { name: 'Show password' })[0]!)
    expect(screen.getByLabelText('Password')).toHaveFocus()
    expect(screen.getByRole('list', { name: 'The password needs' })).toBeInTheDocument()
    // Reached with Tab, it keeps it open too
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Hide password' })).toHaveFocus()
    expect(screen.getByRole('list', { name: 'The password needs' })).toBeInTheDocument()

    await userEvent.click(screen.getByLabelText('Repeat the password'))
    expect(screen.queryByRole('list', { name: 'The password needs' })).not.toBeInTheDocument()
    expect(screen.getByText('Requirements met')).toBeInTheDocument()
    expect(screen.getByText('· Strong')).toBeInTheDocument()
  })

  it('says how many rules are still missing, away from the field', async () => {
    fakeApi({ 'GET /api/user': visitor })
    renderRoutes(routes, '/register')

    await userEvent.type(await screen.findByLabelText('Password'), 'abcdefghij1')
    await userEvent.click(screen.getByLabelText('Repeat the password'))

    expect(screen.getByText('2 requirements missing')).toBeInTheDocument()
  })

  it('catches a password missing a kind of character before sending', async () => {
    const fake = fakeApi({ 'GET /api/user': visitor })
    renderRoutes(routes, '/register')

    await userEvent.type(await screen.findByLabelText('Name'), 'Ann')
    await userEvent.type(screen.getByLabelText('Email'), 'ann@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'long-enough-pa55')
    await userEvent.type(screen.getByLabelText('Repeat the password'), 'long-enough-pa55')
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByText('Add an uppercase and a lowercase letter.')).toBeInTheDocument()
    expect(fake.mock.calls.some(([path]) => path === '/api/auth/register')).toBe(false)
  })

  it('catches the name in the password before sending', async () => {
    const fake = fakeApi({ 'GET /api/user': visitor })
    renderRoutes(routes, '/register')

    await userEvent.type(await screen.findByLabelText('Name'), 'Anna Rossi')
    await userEvent.type(screen.getByLabelText('Email'), 'ann@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'Rossi-2026-abc')
    await userEvent.type(screen.getByLabelText('Repeat the password'), 'Rossi-2026-abc')
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByText('Don\'t use your name or email address in the password.')).toBeInTheDocument()
    expect(fake.mock.calls.some(([path]) => path === '/api/auth/register')).toBe(false)
  })

  it('catches two different passwords before sending', async () => {
    const fake = fakeApi({ 'GET /api/user': visitor })
    renderRoutes(routes, '/register')

    await fillIn('something-else')

    expect(await screen.findByText('The two passwords don\'t match.')).toBeInTheDocument()
    expect(fake.mock.calls.some(([path]) => path === '/api/auth/register')).toBe(false)
  })

  it('shows the server\'s refusal under its field', async () => {
    fakeApi({
      'GET /api/user': visitor,
      'POST /api/auth/register': { status: 422, body: { message: 'Invalid', errors: { password: ['Seen in a data leak.'] } } },
    })
    renderRoutes(routes, '/register')

    await fillIn('Long-enough-pa55')

    expect(await screen.findByText('Seen in a data leak.')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toHaveAttribute('aria-invalid', 'true')
  })
})

describe('Continue with Google', () => {
  it('links to Laravel with the language and the page the user was going to', async () => {
    await i18n.changeLanguage('it')
    fakeApi({ 'GET /api/user': visitor })
    renderRoutes(routes, '/plans')

    const link = await screen.findByRole('link', { name: 'Continua con Google' })
    expect(link).toHaveAttribute('href', '/auth/google/redirect?locale=it&from=%2Fplans')
  })

  it('is on the sign-up page too, without a page to come back to', async () => {
    fakeApi({ 'GET /api/user': visitor })
    renderRoutes(routes, '/register')

    expect(await screen.findByRole('link', { name: 'Continue with Google' }))
      .toHaveAttribute('href', '/auth/google/redirect?locale=en')
  })

  it('shows that it is on its way, and is ready again after Back', async () => {
    fakeApi({ 'GET /api/user': visitor })
    renderRoutes(routes, '/login')
    // jsdom cannot navigate and would only print "Not implemented:
    // navigation"; React's onClick still runs
    const stayHere = (event: MouseEvent) => event.preventDefault()
    document.addEventListener('click', stayHere)
    // Even when the test fails: left behind, it cancels every later click
    onTestFinished(() => document.removeEventListener('click', stayHere))

    const link = await screen.findByRole('link', { name: 'Continue with Google' })
    await userEvent.click(link)
    expect(link).toHaveAttribute('aria-busy', 'true')

    // The browser shows the page again from its back-forward cache
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
    await waitFor(() => expect(link).not.toHaveAttribute('aria-busy'))
  })

  it('says why Google sign-in did not work, in the user\'s language', async () => {
    await i18n.changeLanguage('de')
    fakeApi({ 'GET /api/user': visitor })
    renderRoutes(routes, '/login?error=unverified')

    expect(await screen.findByRole('alert')).toHaveTextContent('Google hat diese E-Mail-Adresse nicht bestätigt')
  })

  it('shows the general message for a code it does not know', async () => {
    fakeApi({ 'GET /api/user': visitor })
    renderRoutes(routes, '/login?error=something-new')

    expect(await screen.findByRole('alert')).toHaveTextContent('Signing in with Google didn\'t work')
  })

  it('shows nothing when there is no error', async () => {
    fakeApi({ 'GET /api/user': visitor })
    renderRoutes(routes, '/login')

    await screen.findByRole('link', { name: 'Continue with Google' })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('ForgotPasswordPage', () => {
  it('confirms that the email was sent', async () => {
    const fake = fakeApi({ 'GET /api/user': visitor, 'POST /api/auth/forgot-password': { status: 200, body: { message: 'Sent' } } })
    renderRoutes(routes, '/forgot-password')

    await userEvent.type(await screen.findByLabelText('Email'), 'ann@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Send the link' }))

    // Worded for an address with no account too: the server answers both alike
    expect(await screen.findByText(/If an account uses this email, the link is on its way/)).toBeInTheDocument()
    expect(sentBody(fake, '/api/auth/forgot-password')).toEqual({ email: 'ann@example.com' })
  })

  it('shows the server\'s message under the field', async () => {
    fakeApi({
      'GET /api/user': visitor,
      'POST /api/auth/forgot-password': { status: 422, body: { message: 'Invalid', errors: { email: ['The email field must be a valid email address.'] } } },
    })
    renderRoutes(routes, '/forgot-password')

    await userEvent.type(await screen.findByLabelText('Email'), 'ann@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Send the link' }))

    expect(await screen.findByText('The email field must be a valid email address.')).toBeInTheDocument()
  })
})

describe('ResetPasswordPage', () => {
  const link = '/reset-password?token=the-token&email=ann%2Bgym%40example.com'

  async function chooseNewPassword() {
    await userEvent.type(await screen.findByLabelText('New password'), 'A-brand-new-pa55')
    await userEvent.type(screen.getByLabelText('Repeat the password'), 'A-brand-new-pa55')
    await userEvent.click(screen.getByRole('button', { name: 'Save the password' }))
  }

  it('sends the token and the email of the link, then goes to sign in', async () => {
    const fake = fakeApi({ 'GET /api/user': visitor, 'POST /api/auth/reset-password': { status: 200, body: { message: 'Done' } } })
    const { router } = renderRoutes(routes, link)

    await chooseNewPassword()

    expect(await screen.findByRole('status')).toHaveTextContent('Password changed')
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
    expect(sentBody(fake, '/api/auth/reset-password')).toEqual({
      token: 'the-token',
      // The + came through the link intact
      email: 'ann+gym@example.com',
      password: 'A-brand-new-pa55',
      password_confirmation: 'A-brand-new-pa55',
    })
  })

  it('shows an expired link at the top, since the email is not a field here', async () => {
    fakeApi({
      'GET /api/user': visitor,
      'POST /api/auth/reset-password': { status: 422, body: { message: 'Invalid', errors: { email: ['This token is invalid.'] } } },
    })
    renderRoutes(routes, link)

    await chooseNewPassword()

    expect(await screen.findByRole('alert')).toHaveTextContent('This token is invalid.')
  })

  it('opens signed in too, and signs out before saving', async () => {
    const session = fakeSession()
    session.signIn()
    const fake = fakeApi({
      'GET /api/user': session.answer,
      'POST /api/auth/logout': () => {
        session.signOut()
        return { status: 204 }
      },
      'POST /api/auth/reset-password': { status: 200, body: { message: 'Done' } },
    })
    const { router } = renderRoutes(routes, link)

    expect(await screen.findByText(/Saving signs you out/)).toBeInTheDocument()
    await chooseNewPassword()

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
    expect(await screen.findByRole('status')).toHaveTextContent('Password changed')
    // Laravel takes a reset from visitors only
    const order = fake.mock.calls.map(([path, init]) => `${init?.method ?? 'GET'} ${path}`).filter(call => call.startsWith('POST'))
    expect(order).toEqual(['POST /api/auth/logout', 'POST /api/auth/reset-password'])
  })

  it('says so when the link has been cut short', async () => {
    fakeApi({ 'GET /api/user': visitor })
    renderRoutes(routes, '/reset-password?email=ann%40example.com')

    expect(await screen.findByRole('heading', { name: 'This link doesn\'t work' })).toBeInTheDocument()
    expect(screen.queryByLabelText('New password')).not.toBeInTheDocument()
  })
})

describe('where the server offers no passwords', () => {
  it('signs in with Google alone, and says it makes the account', async () => {
    fakeApi({ 'GET /api/user': visitor, 'GET /api/auth/options': passwordsOff })
    renderRoutes(routes, '/login')

    expect(await screen.findByRole('link', { name: 'Continue with Google' })).toBeInTheDocument()
    expect(screen.getByText('New here? Continue with Google creates your account.')).toBeInTheDocument()
    expect(screen.queryByLabelText('Email')).not.toBeInTheDocument()
    expect(screen.queryByText('or')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Forgot your password?' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'New here? Create an account' })).not.toBeInTheDocument()
  })

  it('still says why Google sign-in did not work', async () => {
    fakeApi({ 'GET /api/user': visitor, 'GET /api/auth/options': passwordsOff })
    renderRoutes(routes, '/login?error=cancelled')

    expect(await screen.findByRole('link', { name: 'Continue with Google' })).toBeInTheDocument()
    expect(screen.getByText(/cancel/i)).toBeInTheDocument()
  })

  it.each(['/register', '/forgot-password', '/reset-password?token=the-token&email=ann%40example.com'])('sends %s to sign in', async (path) => {
    fakeApi({ 'GET /api/user': visitor, 'GET /api/auth/options': passwordsOff })
    const { router } = renderRoutes(routes, path)

    expect(await screen.findByRole('link', { name: 'Continue with Google' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
  })

  it('offers everything when the server does not say', async () => {
    fakeApi({ 'GET /api/user': visitor, 'GET /api/auth/options': { status: 500, body: null } })
    renderRoutes(routes, '/login')

    expect(await screen.findByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'New here? Create an account' })).toBeInTheDocument()
  })
})
