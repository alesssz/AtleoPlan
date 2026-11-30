/*
 * The language picker. It only changes the account; useAccountPreferences
 * applies it, so the choice follows the user to other devices. Names are in
 * their own language: "Deutsch".
 */
import { useTranslation } from 'react-i18next'
import { useUpdatePreferences } from '@/api/auth'
import { AppSelect } from '@/components/AppSelect'
import { FALLBACK_LANGUAGE, isLanguage, LANGUAGE_NAMES, SUPPORTED_LANGUAGES, type Language } from '@/i18n/languages'

interface LanguageSelectProps {
  /** For the label's htmlFor. */
  id: string
}

export function LanguageSelect({ id }: LanguageSelectProps) {
  const { i18n } = useTranslation()
  const updatePreferences = useUpdatePreferences()
  const current = isLanguage(i18n.resolvedLanguage) ? i18n.resolvedLanguage : FALLBACK_LANGUAGE

  return (
    // Only supported languages are offered, so the cast holds. Screen
    // readers pronounce each name in its own language
    <AppSelect
      id={id}
      value={current}
      onValueChange={language => updatePreferences.mutate({ locale: language as Language })}
      options={SUPPORTED_LANGUAGES.map(language => ({ value: language, label: LANGUAGE_NAMES[language], lang: language }))}
      className="sm:w-56"
    />
  )
}
