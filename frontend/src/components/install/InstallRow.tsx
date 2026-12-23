/*
 * Profile's way to install the app, under This device in the App tab, while
 * it can be installed here; nothing in the installed app.
 */
import { Download } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { SettingGroup } from '@/components/SettingGroup'
import { SettingRow } from '@/components/SettingRow'
import { canInstall, useInstallState } from '@/lib/install-app'
import { InstallButton } from './InstallButton'

export function InstallRow() {
  const { t } = useTranslation()
  if (!canInstall(useInstallState())) return null

  return (
    <SettingGroup title={t('preferences.groups.device')}>
      <SettingRow icon={Download} label={t('install.label')} description={t('install.hint')}>
        <InstallButton />
      </SettingRow>
    </SettingGroup>
  )
}
