/*
 * A new password (sign-up, reset): a PasswordField with a panel under it
 * while it is in use, the rules crossed off as they are met, so nobody learns
 * them one error at a time, and how hard the password is to guess. Away from
 * the field, one line sums it up. The rules only count kinds of character,
 * which "Password1!" meets; the strength, by zxcvbn-ts
 * (lib/password-strength.ts), knows it is one of the most common. It advises
 * and refuses nothing: the rules and the server do.
 */
import { Check, Circle, X } from 'lucide-react'
import { useEffect, useId, useState, type FocusEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { FormFieldProps } from '@/components/FormField'
import { PasswordField } from '@/components/PasswordField'
import { FALLBACK_LANGUAGE, isLanguage } from '@/i18n/languages'
import { PASSWORD_MIN_LENGTH, PASSWORD_RULES, type PasswordRule } from '@/lib/password-rules'
import { checkStrength, type StrengthResult } from '@/lib/password-strength'
import { useDebouncedValue } from '@/lib/useDebouncedValue'
import { cn } from '@/lib/utils'

/** Long enough for a few keys typed in a row, short enough to follow them. */
const STRENGTH_DELAY_MS = 200

const LEVELS = ['weak', 'weak', 'fair', 'good', 'strong'] as const

/** zxcvbn's score 0–4 as the bar's colour. */
const LEVEL_COLOUR: Record<(typeof LEVELS)[number], string> = {
  weak: 'bg-destructive',
  fair: 'bg-warning',
  good: 'bg-success',
  strong: 'bg-success',
}

const RULES = Object.keys(PASSWORD_RULES) as PasswordRule[]

interface NewPasswordFieldProps extends Omit<FormFieldProps, 'type' | 'action'> {
  /** The value typed, watched by the form. */
  password: string
  /** The name and email typed, or known: the strength counts them as guessable. */
  userInputs: string[]
}

export function NewPasswordField({ password, userInputs, ...fieldProps }: NewPasswordFieldProps) {
  const { t } = useTranslation()
  const rulesId = useId()
  // The input or its eye: tapping the eye must not close the panel
  const [inUse, setInUse] = useState(false)
  const strength = useStrength(password, userInputs)
  const missing = RULES.filter(rule => !PASSWORD_RULES[rule](password)).length

  function leave(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) setInUse(false)
  }

  return (
    <div className="flex flex-col gap-2" onFocus={() => setInUse(true)} onBlur={leave}>
      <PasswordField {...fieldProps} aria-describedby={rulesId} />

      {/* Kept in the page while hidden: the input's description reads it */}
      <div hidden={!inUse} className="flex flex-col gap-2.5 rounded-xl border bg-card p-3 text-sm">
        <ul id={rulesId} aria-label={t('auth.passwordHelp.rules')} className="flex flex-col gap-1.5">
          {RULES.map((rule) => {
            const met = PASSWORD_RULES[rule](password)
            const Icon = met ? Check : Circle
            return (
              <li key={rule} className={cn('flex items-center gap-2', met && 'text-muted-foreground line-through decoration-muted-foreground/60')}>
                <Icon aria-hidden="true" className={cn('shrink-0', met ? 'size-4 text-success' : 'size-3.5 text-muted-foreground')} />
                <span>
                  {t(`auth.passwordHelp.${rule}`, { count: PASSWORD_MIN_LENGTH })}
                  <span className="sr-only">{met ? t('auth.passwordHelp.met') : t('auth.passwordHelp.missing')}</span>
                </span>
              </li>
            )
          })}
        </ul>
        <StrengthBar strength={strength} />
      </div>

      {!inUse && <Summary empty={password === ''} missing={missing} strength={strength} />}
    </div>
  )
}

/**
 * zxcvbn's verdict on the password, worked out 200 ms after the last key. The
 * last answer stays while the next is worked out, so the bar moves rather
 * than vanishing at each key; null with nothing typed. Never a TanStack
 * query: the cache is kept on the phone, and a password must not be.
 */
function useStrength(password: string, userInputs: string[]): StrengthResult | null {
  const { i18n } = useTranslation()
  const language = isLanguage(i18n.resolvedLanguage) ? i18n.resolvedLanguage : FALLBACK_LANGUAGE
  const debounced = useDebouncedValue(password, STRENGTH_DELAY_MS)
  const [checked, setChecked] = useState<StrengthResult | null>(null)
  const inputsKey = userInputs.join('\n')

  useEffect(() => {
    if (debounced === '') return
    // A late answer, for a password typed over since, is dropped
    let current = true
    checkStrength(debounced, language, inputsKey.split('\n'))
      .then((result) => {
        if (current) setChecked(result)
      })
      // Without the dictionaries (no network), the rules are still there
      .catch(() => undefined)
    return () => {
      current = false
    }
  }, [debounced, language, inputsKey])

  return password === '' ? null : checked
}

function StrengthBar({ strength }: { strength: StrengthResult | null }) {
  const { t } = useTranslation()
  const level = strength === null ? null : LEVELS[strength.score]

  return (
    <div className="flex flex-col gap-1.5">
      <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-muted">
        {/* A fifth for something typed, a fifth more for each point */}
        <div
          className={cn('h-full rounded-full transition-[width,background-color] duration-300', level !== null && LEVEL_COLOUR[level])}
          style={{ width: strength === null ? 0 : `${20 + strength.score * 20}%` }}
        />
      </div>
      <p className="min-h-5">
        {strength === null || level === null
          ? <span className="text-muted-foreground">{t('auth.passwordHelp.start')}</span>
          : (
              <>
                <span className="font-semibold">{t(`auth.passwordHelp.${level}`)}</span>
                {strength.warning && <span className="text-muted-foreground">{` · ${strength.warning}`}</span>}
              </>
            )}
      </p>
    </div>
  )
}

/** Away from the field: what it needs, what is missing, or that it is fine. */
function Summary({ empty, missing, strength }: { empty: boolean, missing: number, strength: StrengthResult | null }) {
  const { t } = useTranslation()

  if (empty) {
    return <p className="text-sm text-muted-foreground">{t('auth.passwordHelp.summary', { count: PASSWORD_MIN_LENGTH })}</p>
  }
  if (missing > 0) {
    return (
      <p className="flex items-center gap-2 text-sm text-destructive">
        <X aria-hidden="true" className="size-4 shrink-0" />
        {t('auth.passwordHelp.stillMissing', { count: missing })}
      </p>
    )
  }
  return (
    <p className="flex flex-wrap items-center gap-x-2 text-sm">
      <span className="flex items-center gap-2 text-success">
        <Check aria-hidden="true" className="size-4 shrink-0" />
        {t('auth.passwordHelp.allMet')}
      </span>
      {strength !== null && <span className="text-muted-foreground">{`· ${t(`auth.passwordHelp.${LEVELS[strength.score]}`)}`}</span>}
    </p>
  )
}
