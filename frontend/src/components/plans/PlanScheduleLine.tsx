/*
 * Where a plan stands in its duration, in one line: "Week 3 of 8 · started on
 * October 5". Nothing for a plan with no duration.
 */
import { CalendarClock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { PlanSummary } from '@/api/plans'
import { formatDayMonth } from '@/lib/format'
import { planLengthText, planSchedule } from '@/lib/plan-schedule'
import { cn } from '@/lib/utils'

interface PlanScheduleLineProps {
  plan: Pick<PlanSummary, 'duration_weeks' | 'starts_on'>
  /** Now, on the device; a prop so a test can choose the day. */
  today?: Date
  className?: string
}

export function PlanScheduleLine({ plan, today = new Date(), className }: PlanScheduleLineProps) {
  const { t, i18n } = useTranslation()
  if (plan.duration_weeks === null) return null

  const schedule = planSchedule(plan, today)
  const length = planLengthText(plan.duration_weeks, t)
  let text: string
  if (schedule === null) text = t('plans.schedule.notStarted', { length })
  else if (schedule.state === 'upcoming') text = t('plans.schedule.upcoming', { length, date: formatDayMonth(schedule.start, i18n.language) })
  else if (schedule.state === 'ended') text = t('plans.schedule.ended', { length, date: formatDayMonth(schedule.lastDay, i18n.language) })
  else text = t('plans.schedule.week', { week: schedule.week, weeks: schedule.weeks, date: formatDayMonth(schedule.start, i18n.language) })

  return (
    <p className={cn('flex items-center gap-2 text-sm text-muted-foreground', className)}>
      <CalendarClock aria-hidden="true" className="size-4 shrink-0" />
      {text}
    </p>
  )
}
