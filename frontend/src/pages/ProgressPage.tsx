/*
 * Progress's Overview (`/progress`): this week's workouts and time, the
 * streak, the records broken lately, the last 12 weeks, this week's sets per
 * muscle group and the active plan's days. The weeks and the days come from a
 * year of the calendar, which also lets a streak reach 52.
 */
import { Play, TrendingUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useCalendar } from '@/api/sessions'
import { EmptyState } from '@/components/EmptyState'
import { MuscleSetsCard } from '@/components/progress/MuscleSetsCard'
import { PlanDaysCard } from '@/components/progress/PlanDaysCard'
import { RecentRecords } from '@/components/progress/RecentRecords'
import { ThisWeek } from '@/components/progress/ThisWeek'
import { WeeksSection } from '@/components/progress/WeeksSection'
import { lastWeeks, streakOf, weekTotals } from '@/components/progress/weeks'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { LoadError } from '@/components/LoadError'
import { Loading } from '@/components/Loading'
import { shownData } from '@/lib/shown-data'

const WEEKS_SHOWN = 12

/** 364 days, within the calendar's year. */
const WEEKS_READ = 52

export function ProgressPage() {
  const { t } = useTranslation()
  // Once: a page left open past Sunday midnight keeps the weeks it shows
  const [today] = useState(() => new Date())
  const weeks = useMemo(() => lastWeeks(today, WEEKS_READ), [today])
  const thisWeek = weeks.at(-1)!
  const calendar = useCalendar(useMemo(() => ({ from: weeks[0]!.from, to: thisWeek.to }), [weeks, thisWeek]))
  const sessions = shownData(calendar)

  if (calendar.isPending) {
    return (
      <Loading label={t('progress.loading')} className="gap-6">
        <Skeleton className="h-44 w-full rounded-3xl" />
        <Skeleton className="h-64 w-full rounded-3xl" />
      </Loading>
    )
  }

  if (sessions === undefined) {
    return <LoadError message={t('progress.loadError')} query={calendar} />
  }

  if (sessions.length === 0) {
    return (
      <EmptyState
        icon={TrendingUp}
        title={t('progress.emptyTitle')}
        description={t('progress.emptyText')}
        actions={(
          <Button asChild size="xl">
            <Link to="/">
              <Play aria-hidden="true" />
              {t('progress.start')}
            </Link>
          </Button>
        )}
      />
    )
  }

  const totals = weekTotals(sessions, weeks)

  return (
    <div className="flex flex-col gap-6">
      <ThisWeek week={totals.at(-1)!} streak={streakOf(totals)} />
      <RecentRecords />
      <WeeksSection weeks={totals.slice(-WEEKS_SHOWN)} />
      <MuscleSetsCard week={thisWeek} />
      <PlanDaysCard sessions={sessions} today={today} />
    </div>
  )
}
