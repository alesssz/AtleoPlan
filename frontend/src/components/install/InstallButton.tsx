/*
 * Install, on Profile's row and Home's banner: the browser's own window where
 * it has one, else the steps of its menu.
 */
import { Download } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { promptInstall, useInstallState } from '@/lib/install-app'
import { InstallSteps } from './InstallSteps'

interface InstallButtonProps {
  /** xl where a finger taps it: Home's banner shows on touch screens only. */
  size?: 'default' | 'xl'
}

export function InstallButton({ size = 'default' }: InstallButtonProps) {
  const { t } = useTranslation()
  const { manual } = useInstallState()
  const [stepsOpen, setStepsOpen] = useState(false)

  return (
    <>
      <Button
        variant="outline"
        size={size}
        onClick={() => {
          if (!promptInstall()) setStepsOpen(true)
        }}
      >
        <Download aria-hidden="true" />
        {t('install.button')}
      </Button>
      {manual && <InstallSteps way={manual} open={stepsOpen} onOpenChange={setStepsOpen} />}
    </>
  )
}
