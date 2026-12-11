/*
 * Signs nobody in: once the server has answered, the page says to check the
 * inbox. A new address gets the confirmation link, a taken one an email to its
 * owner; the server answers both alike, so the page cannot tell them apart
 * either. Google's button is offered here too: it creates the account for a
 * new address.
 */
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useSignUp } from '@/api/auth'
import { FormBanner } from '@/components/FormBanner'
import { FormField } from '@/components/FormField'
import { GoogleSignInButton } from '@/components/GoogleSignIn'
import { NewPasswordField } from '@/components/NewPasswordField'
import { PageHeader } from '@/components/PageHeader'
import { PasswordField } from '@/components/PasswordField'
import { Button } from '@/components/ui/button'
import { FALLBACK_LANGUAGE, isLanguage } from '@/i18n/languages'
import { showRequestError } from '@/lib/form'
import { signUpSchema, type SignUpValues } from './auth-schemas'

export function RegisterPage() {
  const { t, i18n } = useTranslation()
  const signUp = useSignUp()
  const form = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema(t)),
    defaultValues: { name: '', email: '', password: '', password_confirmation: '' },
  })
  const { errors } = form.formState
  const [name, email, password] = useWatch({ control: form.control, name: ['name', 'email', 'password'] })

  function onSubmit(values: SignUpValues) {
    // The new account starts in the language in use now
    const locale = isLanguage(i18n.resolvedLanguage) ? i18n.resolvedLanguage : FALLBACK_LANGUAGE
    signUp.mutate({ ...values, locale }, {
      onError: error => showRequestError(error, form.setError, ['name', 'email', 'password', 'password_confirmation'], t),
    })
  }

  if (signUp.isSuccess) {
    return (
      <>
        <PageHeader eyebrow={t('auth.signUp.sent.eyebrow')} title={t('auth.signUp.sent.title')} />

        <div className="flex flex-col gap-5">
          <FormBanner variant="success">{t('auth.signUp.sent.text', { email: signUp.variables.email })}</FormBanner>
          <p className="text-sm text-muted-foreground">{t('auth.signUp.sent.next')}</p>
          <Button asChild size="xl">
            <Link to="/login">{t('auth.signUp.sent.signIn')}</Link>
          </Button>
        </div>

        {/* Back to the form as it was filled in, to correct the address */}
        <div className="mt-2 flex flex-col items-center">
          <Button variant="link" className="min-h-12 font-semibold" onClick={() => signUp.reset()}>
            {t('auth.signUp.sent.startAgain')}
          </Button>
        </div>
      </>
    )
  }

  return (
    <>
      {/* The eyebrow stays: these screens have no navigation saying where the user is */}
      <PageHeader eyebrow={t('auth.signUp.eyebrow')} title={t('auth.signUp.title')} description={t('auth.signUp.description')} />

      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
        {errors.root?.message && <FormBanner variant="error">{errors.root.message}</FormBanner>}

        <FormField label={t('auth.fields.name')} autoComplete="name" error={errors.name?.message} {...form.register('name')} />
        <FormField label={t('auth.fields.email')} type="email" autoComplete="username" inputMode="email" error={errors.email?.message} {...form.register('email')} />
        <NewPasswordField label={t('auth.fields.password')} autoComplete="new-password" error={errors.password?.message} password={password} userInputs={[name, email]} {...form.register('password')} />
        <PasswordField label={t('auth.fields.passwordConfirmation')} autoComplete="new-password" error={errors.password_confirmation?.message} {...form.register('password_confirmation')} />

        <Button type="submit" size="xl" pending={signUp.isPending}>{t('auth.signUp.submit')}</Button>
      </form>

      <GoogleSignInButton />

      <nav aria-label={t('auth.otherOptions')} className="mt-2 flex flex-col items-center">
        <Link to="/login" className="flex min-h-12 items-center text-sm font-semibold text-primary">
          {t('auth.signUp.haveAccount')}
        </Link>
      </nav>
    </>
  )
}
