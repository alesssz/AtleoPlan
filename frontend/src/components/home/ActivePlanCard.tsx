/*
 * The active plan's card on Home: its days as tiles, each with its numbers, so
 * they are chosen side by side, and one Start under them. A tile only chooses
 * and Start starts: a workout started by a stray tap stays in progress until
 * it is finished. A plan with a duration says its week, and from its last
 * week on that it is ending (PlanEndingNotice).
 */
import { Play } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { HomeData } from '@/api/home'
import type { PlanSummary } from '@/api/plans'
import { PlanScheduleLine } from '@/components/plans/PlanScheduleLine'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { PlanEndingNotice } from './PlanEndingNotice'

interface ActivePlanCardProps {
  plan: PlanSummary
  home: HomeData
  /** True when a workout is already in progress on this phone. */
  busy: boolean
  /** From the tap on Start until workout mode opens. */
  starting: boolean
  /** True when the plan could not be read to start (offline). */
  failed: boolean
  onStart: (dayId: string) => void
  className?: string
}

export function ActivePlanCard({ plan, home, busy, starting, failed, onStart, className }: ActivePlanCardProps) {
  const { t } = useTranslation()
  const [chosenId, setChosenId] = useState(home.suggested_day_id ?? home.days[0]?.id ?? null)
  // The first day when the chosen one has gone (the plan changed meanwhile)
  const day = home.days.find(candidate => candidate.id === chosenId) ?? home.days[0]
  const lastId = home.last_day?.id ?? null
  /** What a tile says above its name, if anything. */
  const markOf = (dayId: string | undefined) => dayId === home.suggested_day_id
    ? <Badge>{t('home.suggested')}</Badge>
    : dayId === lastId ? t('home.lastDone') : null

  return (
    <section aria-labelledby="active-plan-title" className={cn('@container border-glow flex flex-col rounded-3xl p-6 sm:p-8', className)}>
      <p className="mb-1 text-xs font-bold tracking-[0.2em] text-primary uppercase">{t('home.activePlan')}</p>
      <h2 id="active-plan-title" className="font-heading text-lg font-extrabold tracking-tight">
        <Link to={`/plans/${plan.id}`} className="hover:underline">{plan.name}</Link>
      </h2>
      <PlanScheduleLine plan={plan} className="mt-1" />
      <PlanEndingNotice plan={plan} />

      {day === undefined
        ? (
            <div className="mt-6 flex flex-col items-start gap-4">
              <p className="text-muted-foreground">{t('home.noDays')}</p>
              <Button asChild variant="outline" size="xl">
                <Link to={`/plans/${plan.id}/edit`}>{t('home.editPlan')}</Link>
              </Button>
            </div>
          )
        : (
            <div className="mt-6 flex flex-col gap-4">
              {/* Two tiles a row once the card has room, one under the other
                  on a phone; an odd last one takes the whole row, rather than
                  leave half of it empty */}
              <ul aria-label={t('home.planDays')} className="grid gap-3 @md:grid-cols-2">
                {home.days.map((entry, index) => {
                  const chosen = entry.id === day.id
                  const alone = home.days.length % 2 === 1 && index === home.days.length - 1
                  const mark = markOf(entry.id)
                  // The other tile of its row, from 28rem
                  const partnerMark = alone ? null : markOf(home.days[index % 2 === 0 ? index + 1 : index - 1]?.id)
                  return (
                    <li key={entry.id} className={cn(alone && '@md:col-span-2')}>
                      {/* The chosen look repeats its classes with dark:, or
                          the outline button's dark-theme colours would win */}
                      <Button
                        variant="outline"
                        aria-pressed={chosen}
                        onClick={() => setChosenId(entry.id)}
                        className={cn(
                          'h-full w-full flex-col items-start justify-start gap-1 rounded-2xl px-4 py-3 text-left whitespace-normal',
                          chosen && 'border-primary bg-primary/15 text-foreground dark:border-primary dark:bg-primary/15',
                        )}
                      >
                        {/* Kept empty when the other tile of the row has one, so
                            the names line up; left out otherwise */}
                        <span className={cn('min-h-5 items-center text-xs text-muted-foreground', mark !== null ? 'flex' : partnerMark !== null ? 'hidden @md:flex' : 'hidden')}>
                          {mark}
                        </span>
                        <span className="font-heading text-lg leading-tight font-extrabold text-balance">{entry.name}</span>
                        <span className="text-sm font-normal text-muted-foreground">
                          {entry.estimated_minutes > 0
                            ? `${t('home.exercises', { count: entry.exercises })} · ${t('home.minutes', { count: entry.estimated_minutes })}`
                            : t('home.exercises', { count: entry.exercises })}
                        </span>
                      </Button>
                    </li>
                  )
                })}
              </ul>

              <Button size="xl" className="w-full" disabled={busy || day.exercises === 0} pending={starting} onClick={() => onStart(day.id)}>
                <Play aria-hidden="true" />
                {t('home.startDay', { day: day.name })}
              </Button>
              {busy && <p className="text-sm text-muted-foreground">{t('workout.busy')}</p>}
              {failed && <p role="alert" className="text-sm text-destructive">{t('home.startError')}</p>}
            </div>
          )}
    </section>
  )
}
