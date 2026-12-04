/*
 * This week's working sets per muscle group, most first, each with a bar as
 * long as its share of the most: plain bars, no chart needed for a list.
 */
import { useTranslation } from 'react-i18next'
import { useMuscleSets } from '@/api/progress'
import { Skeleton } from '@/components/ui/skeleton'
import type { Span } from '@/lib/calendar'
import { shownData } from '@/lib/shown-data'
import { CardSection } from '@/components/CardSection'

export function MuscleSetsCard({ week }: { week: Span }) {
  const { t, i18n } = useTranslation()
  const query = useMuscleSets(week, i18n.language)
  const muscles = shownData(query)
  const most = Math.max(1, ...(muscles ?? []).map(entry => entry.sets))

  return (
    <CardSection title={t('progress.muscleSetsTitle')} hint={t('progress.muscleSetsHint')}>

      {query.isPending && <Skeleton className="h-24 w-full rounded-2xl" />}
      {!query.isPending && muscles === undefined && <p role="alert" className="text-sm">{t('progress.loadError')}</p>}
      {muscles?.length === 0 && <p className="text-sm text-muted-foreground">{t('progress.muscleSetsEmpty')}</p>}

      {muscles !== undefined && muscles.length > 0 && (
        <ul className="flex flex-col gap-3">
          {muscles.map(({ muscle, sets }) => (
            <li key={muscle.id} className="grid grid-cols-[minmax(0,8rem)_1fr_2rem] items-center gap-3 text-sm">
              <span className="truncate first-letter:uppercase">{muscle.name}</span>
              <span aria-hidden="true" className="h-2.5 rounded-full bg-muted">
                <span className="block h-full rounded-full bg-primary" style={{ width: `${(sets / most) * 100}%` }} />
              </span>
              <span className="text-right font-semibold tabular-nums">
                <span className="sr-only">{t('progress.muscleSets', { count: sets })}</span>
                <span aria-hidden="true">{sets}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </CardSection>
  )
}
