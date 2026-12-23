/*
 * The invitation to install the app, on Home: on touch screens only, where
 * the browser's bars take the most room, and while the app can be installed.
 * Closed, it stays closed in this browser, for whoever signs in on it; Profile
 * still offers Install.
 */
import { Download, X } from 'lucide-react'
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { canInstall, useInstallState } from '@/lib/install-app'
import { readStored, writeStored } from '@/lib/owned-storage'
import { useTouchScreen } from '@/lib/useTouchScreen'
import { InstallButton } from './InstallButton'

/** The browser's, not a user's: the phone is the same whoever signs in. */
const DISMISSED_KEY = 'atleoplan.installBannerDismissed'

export function InstallBanner() {
  const { t } = useTranslation()
  const available = canInstall(useInstallState())
  const touch = useTouchScreen()
  const titleId = useId()
  const [dismissed, setDismissed] = useState(() => readStored<boolean>(DISMISSED_KEY) === true)

  if (!available || !touch || dismissed) return null

  function dismiss() {
    writeStored(DISMISSED_KEY, true)
    setDismissed(true)
  }

  return (
    <section aria-labelledby={titleId} className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card/60 p-4">
      {/* The icon tinted as Profile's rows have theirs; the card and the
          button stay neutral, the lime kept for Start and a workout in
          progress */}
      <div className="flex flex-1 basis-48 items-start gap-3">
        <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">
          <Download className="size-5" />
        </span>
        <div>
          <h2 id={titleId} className="font-semibold">{t('install.title')}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{t('install.banner')}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <InstallButton size="xl" />
        <Button variant="ghost" size="icon" className="size-12 rounded-xl" aria-label={t('install.dismiss')} onClick={dismiss}>
          <X aria-hidden="true" />
        </Button>
      </div>
    </section>
  )
}
