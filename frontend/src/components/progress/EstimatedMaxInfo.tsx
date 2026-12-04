/*
 * The "i" beside an estimated one-rep max: what it is, a tap away, rather
 * than a line under the list nobody reads. Never inside a link: a button
 * there is invalid; beside one stretched over its row instead.
 */
import { Info } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

export function EstimatedMaxInfo({ className }: { className?: string }) {
  const { t } = useTranslation()
  return (
    <Popover>
      <PopoverTrigger
        aria-label={t('progress.records.estimatedInfo.label')}
        // A larger target than the icon, without moving what is around it;
        // above a row's stretched link
        className={cn('relative z-10 inline-flex size-4 shrink-0 items-center justify-center rounded-full align-middle text-muted-foreground after:absolute after:-inset-3 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none', className)}
      >
        <Info aria-hidden="true" className="size-4" />
      </PopoverTrigger>
      <PopoverContent>
        <p className="font-semibold">{t('progress.records.kind.e1rm')}</p>
        <p className="mt-1 text-muted-foreground">{t('progress.records.estimatedInfo.text')}</p>
      </PopoverContent>
    </Popover>
  )
}
