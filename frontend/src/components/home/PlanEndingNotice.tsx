/*
 * On the active plan's card, from the plan's last week on: it is ending, or
 * has ended. Three ways on: more weeks, close it to choose the next, or
 * ignore it (remembered on the server, so no other device shows it again; a
 * new duration or start brings it back).
 */
import { Archive, CalendarClock, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { useDismissPlanEnding, useExtendPlan, usePlanAction, type PlanSummary } from '@/api/plans'
import { Button } from '@/components/ui/button'
import { formatDayMonth } from '@/lib/format'
import { endingNoticeDue } from '@/lib/plan-schedule'
import { MAX_DURATION_WEEKS } from '@/components/plans/plan-draft'

/** The weeks offered, those that still fit in a year. */
const EXTENSIONS = [1, 2, 4]

interface PlanEndingNoticeProps {
  plan: PlanSummary
  /** Now, on the device; a prop so a test can choose the day. */
  today?: Date
}

export function PlanEndingNotice({ plan, today = new Date() }: PlanEndingNoticeProps) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const extend = useExtendPlan(plan.id)
  const dismiss = useDismissPlanEnding(plan.id)
  const close = usePlanAction(plan.id)
  const schedule = endingNoticeDue(plan, today)
  if (schedule === null) return null

  const busy = extend.isPending || dismiss.isPending || close.isPending
  const ended = schedule.state === 'ended'
  const date = formatDayMonth(schedule.lastDay, i18n.language)
  const extensions = EXTENSIONS.filter(weeks => schedule.weeks + weeks <= MAX_DURATION_WEEKS)

  /** Archived, so no longer active: the plan list is where the next one is chosen. */
  function closePlan() {
    close.mutate('archive', { onSuccess: () => void navigate('/plans') })
  }

  return (
    <section aria-labelledby="plan-ending-title" className="mt-6 flex flex-col gap-4 rounded-2xl border border-warning/40 bg-warning/10 p-4">
      <div className="flex items-start gap-3">
        <CalendarClock aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-warning" />
        <div className="flex flex-col gap-1">
          <h3 id="plan-ending-title" className="font-semibold">{ended ? t('home.ending.endedTitle') : t('home.ending.lastWeekTitle')}</h3>
          <p className="text-sm text-muted-foreground">
            {ended ? t('home.ending.endedText', { weeks: schedule.weeks, date }) : t('home.ending.lastWeekText', { weeks: schedule.weeks, date })}
          </p>
        </div>
      </div>

      {extensions.length > 0 && (
        <div role="group" aria-label={t('home.ending.extend')} className="flex flex-wrap gap-2">
          {extensions.map(weeks => (
            <Button key={weeks} variant="outline" className="min-h-12 rounded-full px-4" disabled={busy} pending={extend.isPending && extend.variables === weeks} onClick={() => extend.mutate(weeks)}>
              <Plus aria-hidden="true" />
              {t('home.ending.addWeeks', { count: weeks })}
            </Button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="min-h-12 px-4" disabled={busy} pending={close.isPending} onClick={closePlan}>
          <Archive aria-hidden="true" />
          {t('home.ending.close')}
        </Button>
        <Button variant="ghost" className="min-h-12 px-4" disabled={busy} pending={dismiss.isPending} onClick={() => dismiss.mutate()}>
          {t('home.ending.ignore')}
        </Button>
      </div>

      {(extend.isError || dismiss.isError || close.isError) && <p role="alert" className="text-sm text-destructive">{t('home.ending.error')}</p>}
    </section>
  )
}
