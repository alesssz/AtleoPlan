/*
 * Every exercise done, compact: one line each, no photo, ordered by the most
 * workouts, the latest or the name, and filtered by main muscle, 15 at a
 * time. A list of rows on a phone; a table with its columns once the tab is
 * wide enough (its own width, as the sidebar takes a share).
 */
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { DoneExercise } from '@/api/progress'
import { AppSelect } from '@/components/AppSelect'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { DONE_ORDERS, lastVerdict, sortDone, type DoneOrder } from './exercise-progress'
import { VerdictMark } from './VerdictMark'

const PAGE = 15

interface DoneExercisesListProps {
  entries: DoneExercise[]
  order: DoneOrder
  onOrder: (order: DoneOrder) => void
  /** A main muscle's slug; null for all. */
  muscle: string | null
  onMuscle: (slug: string | null) => void
  /** Ordering and filtering hidden while searching: the search narrows enough. */
  controls?: boolean
}

function mainMuscle(entry: DoneExercise) {
  return entry.exercise.muscles.find(muscle => muscle.role === 'primary') ?? null
}

export function DoneExercisesList({ entries, order, onOrder, muscle, onMuscle, controls = true }: DoneExercisesListProps) {
  const { t, i18n } = useTranslation()
  const [shown, setShown] = useState(PAGE)
  const date = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short', year: 'numeric' })

  // The muscles there are, the most exercises first
  const muscles = [...entries.reduce((count, entry) => {
    const main = mainMuscle(entry)
    if (main) count.set(main.slug, { name: main.name, count: (count.get(main.slug)?.count ?? 0) + 1 })
    return count
  }, new Map<string, { name: string, count: number }>())].sort((a, b) => b[1].count - a[1].count)
  const filtered = sortDone(entries.filter(entry => muscle === null || mainMuscle(entry)?.slug === muscle), order, i18n.language)

  // A new choice starts from the first page
  function chooseOrder(value: DoneOrder) {
    onOrder(value)
    setShown(PAGE)
  }

  function chooseMuscle(slug: string | null) {
    onMuscle(slug)
    setShown(PAGE)
  }

  const chip = (pressed: boolean) => cn('min-h-9 shrink-0 rounded-full border px-3.5 text-sm transition-colors', pressed ? 'border-primary bg-primary font-bold text-primary-foreground' : 'text-muted-foreground hover:bg-muted/60')

  return (
    <div className="@container flex flex-col gap-4">
      {/* One line: the three orders, then the muscle as a select, which
          holds seventeen without a row of pills running off the screen */}
      {controls && (
        <div className="flex flex-wrap items-center gap-3">
          <div role="group" aria-label={t('progress.exercises.orderLabel')} className="flex gap-2">
            {DONE_ORDERS.map(value => (
              <button key={value} type="button" aria-pressed={order === value} onClick={() => chooseOrder(value)} className={chip(order === value)}>
                {t(`progress.exercises.order.${value}`)}
              </button>
            ))}
          </div>
          {muscles.length > 1 && (
            <AppSelect
              label={t('progress.exercises.muscleLabel')}
              value={muscle ?? ''}
              onValueChange={value => chooseMuscle(value === '' ? null : value)}
              options={[
                { value: '', label: t('progress.exercises.allMuscles') },
                ...muscles.map(([slug, { name, count }]) => ({ value: slug, label: `${name.charAt(0).toLocaleUpperCase(i18n.language)}${name.slice(1)} (${count})` })),
              ]}
              className="@lg:ml-auto @lg:w-60"
            />
          )}
        </div>
      )}

      {filtered.length === 0 && <p className="text-muted-foreground">{t('progress.exercises.noMatch')}</p>}

      {filtered.length > 0 && (
        <div className="overflow-hidden rounded-2xl border bg-card/60">
          {/* The table's heads, wide only; each row's link says it all */}
          <div aria-hidden="true" className="hidden grid-cols-[minmax(0,1fr)_7rem_7.5rem_5.5rem_6.5rem] gap-3 border-b px-4 py-2.5 text-xs font-bold tracking-wider text-muted-foreground uppercase @2xl:grid">
            <span>{t('progress.exercises.columns.exercise')}</span>
            <span>{t('progress.exercises.columns.muscle')}</span>
            <span>{t('progress.exercises.columns.last')}</span>
            <span>{t('progress.exercises.columns.workouts')}</span>
            <span>{t('progress.exercises.columns.verdict')}</span>
          </div>
          <ul className="divide-y divide-border">
            {filtered.slice(0, shown).map((entry) => {
              const lastDone = date.format(new Date(entry.last_done_at))
              const workouts = t('progress.workoutsCount', { count: entry.workouts })
              return (
                <li key={entry.exercise.id}>
                  <Link to={`/progress/exercises/${entry.exercise.id}`} className="flex min-h-12 items-center gap-3 px-4 py-2.5 transition-colors hover:bg-muted/60 @2xl:grid @2xl:grid-cols-[minmax(0,1fr)_7rem_7.5rem_5.5rem_6.5rem]">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{entry.exercise.name}</span>
                      <span className="block truncate text-xs text-muted-foreground @2xl:hidden">{`${workouts} · ${lastDone}`}</span>
                    </span>
                    <span className="hidden truncate text-sm text-muted-foreground first-letter:uppercase @2xl:block">{mainMuscle(entry)?.name ?? ''}</span>
                    <span className="hidden text-sm text-muted-foreground @2xl:block">{lastDone}</span>
                    <span className="hidden text-sm tabular-nums @2xl:block">{entry.workouts}</span>
                    <VerdictMark verdict={lastVerdict(entry)} />
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {filtered.length > shown && (
        <Button variant="outline" size="xl" className="self-center" onClick={() => setShown(count => count + PAGE)}>
          {t('progress.exercises.showMore', { count: filtered.length - shown })}
        </Button>
      )}
    </div>
  )
}
