/*
 * The active plan's days, one row each: how many times it was done, when
 * last, and its minutes on average against its estimate ("8 times · 3 days
 * ago", "62 min", "on average · estimate 55 min"). Together, so the day skipped and the day that runs long
 * stand out. Nothing with no active plan, or while Home's answer is missing.
 */
import { useTranslation } from 'react-i18next'
import { useHome } from '@/api/home'
import type { CalendarSession } from '@/api/sessions'
import { CardSection } from '@/components/CardSection'
import { formatDaysAgo } from '@/lib/format'
import { shownData } from '@/lib/shown-data'
import { planDayStats, type PlanDayStats } from './plan-days'

interface PlanDaysCardProps {
  /** The Overview's year of the calendar. */
  sessions: CalendarSession[]
  today: Date
}

export function PlanDaysCard({ sessions, today }: PlanDaysCardProps) {
  const { t, i18n } = useTranslation()
  const home = shownData(useHome())
  const plan = home?.active_plan

  if (plan == null || home === undefined || home.days.length === 0) return null

  return (
    <CardSection title={t('progress.planDays.title')} hint={t('progress.planDays.hint', { plan: plan.name })}>
      <ul className="flex flex-col divide-y divide-border">
        {planDayStats(home.days, sessions).map(stats => (
          <li key={stats.day.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
            <span className="min-w-0">
              <span className="block truncate font-semibold">{stats.day.name}</span>
              <span className="block text-sm text-muted-foreground">
                {stats.lastStartedAt === null
                  ? t('progress.planDays.never')
                  : `${t('progress.planDays.count', { count: stats.count })} · ${formatDaysAgo(stats.lastStartedAt, today, i18n.language)}`}
              </span>
            </span>
            <DayTime stats={stats} />
          </li>
        ))}
      </ul>
    </CardSection>
  )
}

/**
 * "62 min" over "on average · estimate 55 min": what it took, said in words
 * beside the number, so the two are not mistaken for each other at a glance.
 */
function DayTime({ stats }: { stats: PlanDayStats }) {
  const { t } = useTranslation()
  const average = stats.averageMinutes
  // 0 for a day with no sets: nothing to compare with
  const estimate = stats.day.estimated_minutes > 0 ? stats.day.estimated_minutes : null
  if (average === null && estimate === null) return null

  const note = [
    average !== null && t('progress.planDays.onAverage'),
    estimate !== null && t('progress.planDays.estimate', { value: estimate }),
  ].filter(Boolean).join(' · ')

  return (
    <span className="shrink-0 text-right">
      {average !== null && <span className="block font-semibold tabular-nums">{t('progress.planDays.minutes', { value: average })}</span>}
      <span className="block text-xs text-muted-foreground tabular-nums">{note}</span>
    </span>
  )
}
