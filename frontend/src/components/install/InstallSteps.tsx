/*
 * The steps to install the app where the browser gives the page no install
 * window: every browser on an iPhone or an iPad (their Share menu), Firefox
 * on Android (its own menu). Each step an icon, then the words, the item to
 * tap in bold.
 */
import { Check, EllipsisVertical, Share, SquarePlus, type LucideIcon } from 'lucide-react'
import { Trans, useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { ManualInstall } from '@/lib/install-app'

/** Each step's icon and words, in order. Spelled out: the keys are typed. */
const STEPS = {
  ios: [
    [Share, 'install.ios.step1'],
    [SquarePlus, 'install.ios.step2'],
    [Check, 'install.ios.step3'],
  ],
  firefox: [
    [EllipsisVertical, 'install.firefox.step1'],
    [SquarePlus, 'install.firefox.step2'],
    [Check, 'install.firefox.step3'],
  ],
} as const satisfies Record<ManualInstall, readonly (readonly [LucideIcon, string])[]>

interface InstallStepsProps {
  way: ManualInstall
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function InstallSteps({ way, open, onOpenChange }: InstallStepsProps) {
  const { t } = useTranslation()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={t('common.close')} className="flex flex-col gap-4 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl font-extrabold">{t('install.title')}</DialogTitle>
          <DialogDescription>{t(`install.${way}.description`)}</DialogDescription>
        </DialogHeader>
        <ol className="flex flex-col gap-3">
          {STEPS[way].map(([Icon, key]) => (
            <li key={key} className="flex items-start gap-3">
              <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/12 text-primary">
                <Icon className="size-4" />
              </span>
              <span className="pt-1">
                <Trans i18nKey={key} components={{ b: <strong className="font-semibold" /> }} />
              </span>
            </li>
          ))}
        </ol>
        {way === 'ios' && <p className="text-sm text-muted-foreground">{t('install.ios.note')}</p>}
        <DialogFooter className="sm:justify-start">
          <DialogClose asChild>
            <Button size="xl" variant="ghost">{t('common.close')}</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
