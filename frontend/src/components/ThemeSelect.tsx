/*
 * The theme picker. Like LanguageSelect, it only changes the account;
 * useAccountPreferences applies it to the page.
 */
import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useUpdatePreferences } from '@/api/auth'
import { AppSelect } from '@/components/AppSelect'
import { THEMES, type Theme } from '@/theme/theme'
import { useTheme } from '@/theme/useTheme'

const THEME_ICONS: Record<Theme, LucideIcon> = {
  dark: Moon,
  light: Sun,
  system: Monitor,
}

interface ThemeSelectProps {
  /** For the label's htmlFor. */
  id: string
}

export function ThemeSelect({ id }: ThemeSelectProps) {
  const { t } = useTranslation()
  const { theme } = useTheme()
  const updatePreferences = useUpdatePreferences()

  return (
    <AppSelect
      id={id}
      value={theme}
      onValueChange={value => updatePreferences.mutate({ theme: value as Theme })}
      options={THEMES.map(option => ({ value: option, label: t(`theme.${option}`), icon: THEME_ICONS[option] }))}
      className="sm:w-56"
    />
  )
}
