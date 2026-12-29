/*
 * Signing in does not navigate: the mutation updates the current user and
 * RequireGuest moves on. A failed Google sign-in comes back here with
 * `?error=…`, the link of the confirmation email with `?verify=done` or
 * `?verify=failed` (when signed in already, RequireGuest goes on into the app).
 * Where the server offers no passwords, Google's button alone.
 */
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useSearchParams } from 'react-router'
import { passwordsOffered, useAuthOptions, useSignIn } from '@/api/auth'
import { FormBanner } from '@/components/FormBanner'
import { FormField } from '@/components/FormField'
import { GoogleSignInButton, GoogleSignInError } from '@/components/GoogleSignIn'
import { PageHeader } from '@/components/PageHeader'
import { PasswordField } from '@/components/PasswordField'
import { Button } from '@/components/ui/button'
import { showRequestError } from '@/lib/form'
import { signInSchema, type SignInValues } from './auth-schemas'

export function LoginPage() {
  const { t } = useTranslation()
  const signIn = useSignIn()
  const passwords = passwordsOffered(useAuthOptions())
  // ResetPasswordPage leaves a note in the router's state
  const location = useLocation()
  const passwordChanged = (location.state as { passwordChanged?: boolean } | null)?.passwordChanged === true
  const [searchParams] = useSearchParams()
  const verify = searchParams.get('verify')

  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema(t)),
    defaultValues: { email: '', password: '' },
  })
  const { errors } = form.formState

  function onSubmit(values: SignInValues) {
    // A wrong password comes back on the email field, as Fortify sends it
    signIn.mutate(values, {
      onError: error => showRequestError(error, form.setError, ['email', 'password'], t),
    })
  }

  return (
    <>
      {/* The eyebrow stays: these screens have no navigation saying where the user is */}
      <PageHeader eyebrow={t('auth.signIn.eyebrow')} title={t('auth.signIn.title')} description={t('auth.signIn.description')} />

      {!passwords && (
        <div className="flex flex-col gap-5">
          <GoogleSignInError />
          <GoogleSignInButton alone />
          <p className="text-center text-sm text-muted-foreground">{t('auth.signIn.googleOnly')}</p>
        </div>
      )}

      {passwords && (
        <>
          {/* noValidate: the messages come from the schema, translated */}
          <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
            {passwordChanged && <FormBanner variant="success">{t('auth.resetPassword.done')}</FormBanner>}
            {verify === 'done' && <FormBanner variant="success">{t('auth.verifyEmail.done')}</FormBanner>}
            {verify === 'failed' && <FormBanner variant="error">{t('auth.verifyEmail.failed')}</FormBanner>}
            {errors.root?.message && <FormBanner variant="error">{errors.root.message}</FormBanner>}
            <GoogleSignInError />

            <FormField
              label={t('auth.fields.email')}
              type="email"
              autoComplete="username"
              inputMode="email"
              error={errors.email?.message}
              {...form.register('email')}
            />
            <PasswordField
              label={t('auth.fields.password')}
              autoComplete="current-password"
              error={errors.password?.message}
              {...form.register('password')}
            />

            <Button type="submit" size="xl" pending={signIn.isPending}>{t('auth.signIn.submit')}</Button>
          </form>

          <GoogleSignInButton />

          {/* Side by side when they fit, so the page fits a laptop's screen */}
          <nav aria-label={t('auth.otherOptions')} className="mt-2 flex flex-wrap items-center justify-center gap-x-6">
            <Link to="/forgot-password" className="flex min-h-12 items-center text-sm text-muted-foreground hover:text-foreground">
              {t('auth.signIn.forgot')}
            </Link>
            <Link to="/register" className="flex min-h-12 items-center text-sm font-semibold text-primary">
              {t('auth.signIn.noAccount')}
            </Link>
          </nav>
        </>
      )}
    </>
  )
}
