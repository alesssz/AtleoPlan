/*
 * The active plan's card on Home: its days as tiles, each with its numbers,
 * and one Start under them. A tile only chooses and Start starts: a workout
 * started by a stray tap stays in progress until it is finished. From seven
 * days a menu holds them all and only the chosen one shows, between the day
 * before and the day after, so a long plan keeps the card short. A plan with
 * a duration says its week, and from its last week on that it is ending
 * (PlanEndingNotice).
 */
import { ChevronLeft, ChevronRight, Play } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { HomeData, HomeDay } from '@/api/home'
import type { PlanSummary } from '@/api/plans'
import { MANY_DAYS } from '@/components/plans/DayTabs'
import { PlanScheduleLine } from '@/components/plans/PlanScheduleLine'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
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
            <div className="mt-6 flex flex-1 flex-col gap-4">
              {home.days.length >= MANY_DAYS
                ? <DayWindow days={home.days} day={day} suggestedId={home.suggested_day_id} lastId={lastId} markOf={markOf} onChoose={setChosenId} />
                : (
                    // Two tiles a row once the card has room, one under the
                    // other on a phone; an odd last one takes the whole row,
                    // rather than leave half of it empty
                    <ul aria-label={t('home.planDays')} className="grid gap-3 @md:grid-cols-2">
                      {home.days.map((entry, index) => {
                        const alone = home.days.length % 2 === 1 && index === home.days.length - 1
                        const mark = markOf(entry.id)
                        // The other tile of its row, from 28rem
                        const partnerMark = alone ? null : markOf(home.days[index % 2 === 0 ? index + 1 : index - 1]?.id)
                        return (
                          <li key={entry.id} className={cn(alone && '@md:col-span-2')}>
                            <DayTile
                              day={entry}
                              chosen={entry.id === day.id}
                              onChoose={setChosenId}
                              // Kept empty when the other tile of the row has
                              // one, so the names line up; left out otherwise
                              mark={mark}
                              markClassName={mark !== null ? 'flex' : partnerMark !== null ? 'hidden @md:flex' : 'hidden'}
                            />
                          </li>
                        )
                      })}
                    </ul>
                  )}

              {/* At the bottom when the card is stretched to the calendar's
                  height, as the calendar keeps its summary at its bottom */}
              <Button size="xl" className="mt-auto w-full" disabled={busy || day.exercises === 0} pending={starting} onClick={() => onStart(day.id)}>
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

interface DayTileProps {
  day: HomeDay
  chosen: boolean
  onChoose: (dayId: string) => void
  /** "Suggested", "Last time", or what else goes above the name. */
  mark: ReactNode
  /** How the mark's line shows: `flex`, or hidden when nothing needs it. */
  markClassName?: string
  /** The chosen day of a long plan, between its neighbours. */
  large?: boolean
  /** False for a long plan's neighbours: they move the window, and the numbers would not fit beside it. */
  numbers?: boolean
  className?: string
}

/** A day to choose, with its numbers. */
function DayTile({ day, chosen, onChoose, mark, markClassName = 'flex', large = false, numbers = true, className }: DayTileProps) {
  const { t } = useTranslation()
  return (
    // The chosen look repeats its classes with dark:, or the outline button's
    // dark-theme colours would win
    <Button
      variant="outline"
      aria-pressed={chosen}
      onClick={() => onChoose(day.id)}
      className={cn(
        'h-full w-full min-w-0 flex-col items-start justify-start gap-1 rounded-2xl px-4 py-3 text-left whitespace-normal',
        chosen && 'border-primary bg-primary/15 text-foreground dark:border-primary dark:bg-primary/15',
        (large || !numbers) && 'justify-center',
        large && 'py-4',
        className,
      )}
    >
      <span className={cn('min-h-5 items-center gap-1 text-xs text-muted-foreground', markClassName)}>{mark}</span>
      {/* A long plan's tiles keep one height whatever the name, whole in
          the menu and the tooltip: the chosen day's on one line, a
          neighbour's on two, breaking where it must (balanced, a narrow tile
          broke "Day 9 – Back" before its dash) */}
      <span
        title={large || !numbers ? day.name : undefined}
        className={cn(
          'font-heading font-extrabold',
          // Clamped lines need room for the letters below the line: tight,
          // "body" lost its tail
          large ? 'max-w-full truncate text-xl leading-tight' : numbers ? 'text-lg leading-tight text-balance' : 'line-clamp-2 h-[2lh] text-base leading-snug break-words',
        )}
      >
        {day.name}
      </span>
      {numbers && (
        <span className="text-sm font-normal text-muted-foreground">
          {day.estimated_minutes > 0
            ? `${t('home.exercises', { count: day.exercises })} · ${t('home.minutes', { count: day.estimated_minutes })}`
            : t('home.exercises', { count: day.exercises })}
        </span>
      )}
    </Button>
  )
}

interface DayWindowProps {
  days: HomeDay[]
  day: HomeDay
  suggestedId: string | null
  lastId: string | null
  markOf: (dayId: string | undefined) => ReactNode
  onChoose: (dayId: string) => void
}

/**
 * A long plan: every day in a menu, and the chosen one larger, with its
 * numbers, between the day before and the day after, named only, which choose
 * themselves when tapped. Around the
 * cycle, as the plan goes: before the first day is the last.
 */
function DayWindow({ days, day, suggestedId, lastId, markOf, onChoose }: DayWindowProps) {
  const { t } = useTranslation()
  const menuId = useId()
  const index = days.findIndex(candidate => candidate.id === day.id)
  // Never the day itself: the window opens from MANY_DAYS
  const before = days[(index - 1 + days.length) % days.length] ?? day
  const after = days[(index + 1) % days.length] ?? day
  /** "Day 10 · Suggested": the menu holds text only. */
  const optionText = (entry: HomeDay) => {
    const mark = entry.id === suggestedId ? t('home.suggested') : entry.id === lastId ? t('home.lastDone') : null
    return mark === null ? entry.name : `${entry.name} · ${mark}`
  }

  return (
    <div className="flex flex-col gap-3">
      <label htmlFor={menuId} className="sr-only">{t('home.chooseDay')}</label>
      <NativeSelect
        id={menuId}
        value={day.id}
        onChange={event => onChoose(event.target.value)}
        className="w-full [&_select]:h-12 [&_select]:rounded-xl [&_select]:text-base [&_select]:font-semibold"
      >
        {days.map(entry => <NativeSelectOption key={entry.id} value={entry.id}>{optionText(entry)}</NativeSelectOption>)}
      </NativeSelect>
      {/* Three in a row once the card has room; on a phone the chosen day
          takes the row and its neighbours share the one under it */}
      <div className="grid grid-cols-2 gap-3 @md:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)_minmax(0,1fr)]">
        <DayTile
          day={before}
          chosen={false}
          onChoose={onChoose}
          numbers={false}
          mark={markOf(before.id) ?? (
            <>
              <ChevronLeft aria-hidden="true" className="size-3.5" />
              {t('home.dayBefore')}
            </>
          )}
        />
        <DayTile day={day} chosen onChoose={onChoose} mark={markOf(day.id)} large className="-order-1 col-span-2 @md:order-none @md:col-span-1" />
        <DayTile
          day={after}
          chosen={false}
          onChoose={onChoose}
          numbers={false}
          mark={markOf(after.id) ?? (
            <>
              {t('home.dayAfter')}
              <ChevronRight aria-hidden="true" className="size-3.5" />
            </>
          )}
        />
      </div>
    </div>
  )
}
