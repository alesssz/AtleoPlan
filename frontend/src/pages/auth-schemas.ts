/*
 * The sign-in forms' rules: mistakes are caught before anything is sent, in the
 * user's language; the backend checks everything again. Each schema takes `t`,
 * so its messages follow the current language.
 */
import type { TFunction } from 'i18next'
import { z } from 'zod'
import { holdsAccountWord, isTooLong, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, PASSWORD_RULES } from '@/lib/password-rules'

function emailField(t: TFunction) {
  return z.email({ error: t('auth.errors.email') })
}

/** The form shows the first message: the length, then each kind of character. */
function newPasswordField(t: TFunction) {
  return z.string()
    .refine(PASSWORD_RULES.length, { error: t('auth.errors.passwordLength', { count: PASSWORD_MIN_LENGTH }) })
    .refine(password => !isTooLong(password), { error: t('auth.errors.passwordTooLong', { count: PASSWORD_MAX_LENGTH }) })
    .refine(PASSWORD_RULES.cases, { error: t('auth.errors.passwordCases') })
    .refine(PASSWORD_RULES.number, { error: t('auth.errors.passwordNumber') })
    .refine(PASSWORD_RULES.symbol, { error: t('auth.errors.passwordSymbol') })
}

/**
 * The sign-in form. The password only has to be there: it is the server that
 * knows whether it is right, and an old account may have a shorter one.
 */
export function signInSchema(t: TFunction) {
  return z.object({
    email: emailField(t),
    password: z.string().min(1, { error: t('auth.errors.required') }),
  })
}

export type SignInValues = z.infer<ReturnType<typeof signInSchema>>

export function signUpSchema(t: TFunction) {
  return z.object({
    name: z.string().trim().min(1, { error: t('auth.errors.required') }),
    email: emailField(t),
    password: newPasswordField(t),
    password_confirmation: z.string(),
  }).refine(values => !holdsAccountWord(values.password, [values.name, values.email]), {
    error: t('auth.errors.passwordPersonal'),
    path: ['password'],
  }).refine(values => values.password === values.password_confirmation, {
    error: t('auth.errors.passwordMatch'),
    path: ['password_confirmation'],
  })
}

export type SignUpValues = z.infer<ReturnType<typeof signUpSchema>>

export function forgotPasswordSchema(t: TFunction) {
  return z.object({ email: emailField(t) })
}

export type ForgotPasswordValues = z.infer<ReturnType<typeof forgotPasswordSchema>>

/**
 * The email and the token come from the link. The name is not known here: the
 * server refuses a password that holds it.
 */
export function resetPasswordSchema(t: TFunction, email: string) {
  return z.object({
    password: newPasswordField(t),
    password_confirmation: z.string(),
  }).refine(values => !holdsAccountWord(values.password, [email]), {
    error: t('auth.errors.passwordPersonal'),
    path: ['password'],
  }).refine(values => values.password === values.password_confirmation, {
    error: t('auth.errors.passwordMatch'),
    path: ['password_confirmation'],
  })
}

export type ResetPasswordValues = z.infer<ReturnType<typeof resetPasswordSchema>>
