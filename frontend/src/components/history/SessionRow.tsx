/* One past workout in a list (history, and the latest on Progress). */
import { ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { WorkoutSession } from '@/api/sessions'
import { formatDayParts, formatTimeRange } from '@/lib/format'
import { sessionTotals } from './totals'

interface SessionRowProps {
  /** The workout, with its totals. */
  session: WorkoutSession
  /** The month in the day's box, where no heading above the rows names it. */
  withMonth?: boolean
  today?: Date
}

export function SessionRow({ session, withMonth = false, today = new Date() }: SessionRowProps) {
  const { t, i18n } = useTranslation()
  const language = i18n.language
  const started = new Date(session.started_at)
  const { weekday, day, month, year } = formatDayParts(started, language)
  // A year other than this one takes the weekday's place, which says nothing
  // a year on: a fourth line would not fit the box
  const top = withMonth && started.getFullYear() !== today.getFullYear() ? year : weekday
  const totals = sessionTotals(session)
  // When, then the sets: two workouts on the same day are told apart at a
  // glance. The duration reads from the times; the rest is on the workout's page
  const numbers = [
    formatTimeRange(started, session.finished_at ? new Date(session.finished_at) : null, language),
    t('history.sets', { count: totals.sets }),
  ].join(' · ')

  return (
    <Link to={`/progress/history/${session.id}`} className="group flex items-center gap-4 rounded-2xl border bg-card/60 p-4 transition-colors hover:bg-muted/60">
      <div className="grid size-14 shrink-0 place-content-center rounded-xl bg-muted text-center">
        <span className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">{top}</span>
        <span className="font-heading text-xl leading-none font-black tabular-nums">{day}</span>
        {withMonth && <span className="text-[11px] leading-tight font-bold tracking-wider text-muted-foreground uppercase">{month}</span>}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{session.day_name ?? t('workout.free')}</p>
        {session.plan_name && <p className="truncate text-sm text-muted-foreground">{session.plan_name}</p>}
        <p className="mt-1 text-sm text-muted-foreground tabular-nums">{numbers}</p>
      </div>
      <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
    </Link>
  )
}
