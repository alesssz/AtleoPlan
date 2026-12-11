/*
 * The second step of a password reset, opened by the email's link with
 * `?token=…&email=…` (built by the backend's FortifyServiceProvider). Also
 * the way an account made with Google chooses its first password, from a link
 * asked on Profile: so it opens signed in too, and signs out before saving,
 * since Laravel takes a reset from visitors only. Nothing is lost by it: the
 * reset signs out every device anyway, and workouts not yet sent stay on the
 * phone for their owner.
 */
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useCurrentUser, useResetPassword, useSignOut } from '@/api/auth'
import { FormBanner } from '@/components/FormBanner'
import { NewPasswordField } from '@/components/NewPasswordField'
import { PageHeader } from '@/components/PageHeader'
import { PasswordField } from '@/components/PasswordField'
import { Button } from '@/components/ui/button'
import { showRequestError } from '@/lib/form'
import { resetPasswordSchema, type ResetPasswordValues } from './auth-schemas'

export function ResetPasswordPage() {
  const { t } = useTranslation()
  const [searchParams] = useSearchParams()
  // null when the address has been cut short
  const token = searchParams.get('token')
  const email = searchParams.get('email')
  const navigate = useNavigate()
  const resetPassword = useResetPassword()
  const signOut = useSignOut()
  const signedIn = useCurrentUser().data != null
  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema(t, email ?? '')),
    defaultValues: { password: '', password_confirmation: '' },
  })
  const { errors } = form.formState
  const password = useWatch({ control: form.control, name: 'password' })

  /**
   * On success, /login, with a note in the router's state for the confirmation.
   * An expired token comes back on `email`, which is not a visible field, so
   * showRequestError puts its message at the top.
   * @param values the fields' values, already checked
   */
  async function onSubmit(values: ResetPasswordValues) {
    // The form is only drawn with both, as checked below
    if (!token || !email) return
    // A failure shows as the reset's own, which follows
    if (signedIn) await signOut.mutateAsync().catch(() => undefined)
    resetPassword.mutate({ ...values, token, email }, {
      onSuccess: () => void navigate('/login', { replace: true, state: { passwordChanged: true } }),
      onError: error => showRequestError(error, form.setError, ['password', 'password_confirmation'], t),
    })
  }

  // Said at once, rather than a form that can only fail
  if (!token || !email) {
    return (
      <>
        {/* The eyebrow stays: these screens have no navigation saying where the user is */}
        <PageHeader eyebrow={t('auth.resetPassword.eyebrow')} title={t('auth.resetPassword.invalidTitle')} description={t('auth.resetPassword.invalidText')} />
        <Button asChild size="xl" className="w-full">
          <Link to="/forgot-password">{t('auth.resetPassword.askAgain')}</Link>
        </Button>
      </>
    )
  }

  return (
    <>
      <PageHeader eyebrow={t('auth.resetPassword.eyebrow')} title={t('auth.resetPassword.title')} description={t('auth.resetPassword.description', { email })} />

      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
        {errors.root?.message && <FormBanner variant="error">{errors.root.message}</FormBanner>}
        {signedIn && <p className="text-sm text-muted-foreground">{t('auth.resetPassword.signsOut')}</p>}

        <NewPasswordField label={t('auth.fields.newPassword')} autoComplete="new-password" error={errors.password?.message} password={password} userInputs={[email]} {...form.register('password')} />
        <PasswordField label={t('auth.fields.passwordConfirmation')} autoComplete="new-password" error={errors.password_confirmation?.message} {...form.register('password_confirmation')} />

        <Button type="submit" size="xl" pending={signOut.isPending || resetPassword.isPending}>{t('auth.resetPassword.submit')}</Button>
      </form>

      <nav aria-label={t('auth.otherOptions')} className="mt-2 flex flex-col items-center">
        <Link to="/forgot-password" className="flex min-h-12 items-center text-sm text-muted-foreground hover:text-foreground">
          {t('auth.resetPassword.askAgain')}
        </Link>
      </nav>
    </>
  )
}
