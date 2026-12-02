/*
 * The last 12 weeks: the bars, loaded lazily with Recharts, and the same
 * numbers as a list for screen readers.
 */
import { lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDuration } from '@/lib/format'
import type { WeekTotals } from './weeks'

const WeeksChart = lazy(() => import('./WeeksChart'))

export function WeeksSection({ weeks }: { weeks: WeekTotals[] }) {
  const { t, i18n } = useTranslation()
  const label = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short' })
  const bars = weeks.map((week, index) => ({
    label: label.format(week.from),
    workouts: week.workouts,
    summary: [t('progress.workoutsCount', { count: week.workouts }), ...(week.seconds > 0 ? [formatDuration(week.seconds, i18n.language)] : [])].join(' · '),
    current: index === weeks.length - 1,
  }))

  return (
    <section aria-labelledby="weeks-title" className="flex flex-col gap-4 rounded-3xl border bg-card/60 p-5 sm:p-6">
      <div>
        <h2 id="weeks-title" className="font-heading text-lg font-extrabold tracking-tight">{t('progress.weeksTitle', { count: weeks.length })}</h2>
        <p className="text-sm text-muted-foreground">{t('progress.weeksHint')}</p>
      </div>
      <Suspense fallback={<Skeleton className="h-44 w-full rounded-2xl" />}>
        <WeeksChart weeks={bars} />
      </Suspense>
      <ul className="sr-only">
        {weeks.map((week, index) => (
          <li key={week.from.toISOString()}>{`${bars[index]!.label}: ${bars[index]!.summary}`}</li>
        ))}
      </ul>
    </section>
  )
}
