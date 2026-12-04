/*
 * An exercise's progress in a period (D1.4.12): the chart of its measure, the
 * best set, the most reps at each weight, and its workouts, each against the
 * one before. The rules are exercise-progress.ts's.
 */
import { lazy, Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { LoggingType } from '@/api/exercises'
import type { ExerciseWorkout } from '@/api/progress'
import { VERDICT_LOOK } from '@/components/history/verdict-look'
import { durationText, formatDistance, weightIn } from '@/components/plans/plan-format'
import { FillTabsList, FillTabsTrigger } from '@/components/FillTabs'
import { loggedSetText } from '@/components/workout/set-text'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs } from '@/components/ui/tabs'
import { formatNumber, formatWeight, type WeightUnit } from '@/lib/format'
import { cn } from '@/lib/utils'
import { EstimatedMaxInfo } from './EstimatedMaxInfo'
import { bestOf, kindsOf, lowerIsBetter, progressOf, repsAtEachWeight, type ProgressKind, type WorkoutProgress } from './exercise-progress'

const ExerciseChart = lazy(() => import('./ExerciseChart'))

interface ExerciseProgressViewProps {
  loggingType: LoggingType
  /** The period's, the latest first. */
  workouts: ExerciseWorkout[]
  unit: WeightUnit
}

export function ExerciseProgressView({ loggingType, workouts, unit }: ExerciseProgressViewProps) {
  const { t, i18n } = useTranslation()
  const language = i18n.language
  const kinds = kindsOf(workouts, loggingType)
  const [chosen, setChosen] = useState<ProgressKind>('plain')
  const kind = kinds.includes(chosen) ? chosen : kinds[0] ?? 'plain'
  const progress = progressOf(workouts, loggingType, kind)
  const best = bestOf(progress, loggingType)
  const day = new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short' })
  const date = new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', year: 'numeric' })

  /** The measure as words: "~96 kg", "12 reps", "1:05", "2 km". */
  function measureText(entry: WorkoutProgress): string {
    if (kind === 'timed' || loggingType === 'time') return durationText(entry.measure, language)
    // An estimate: whole kilograms or pounds, no false precision
    if (loggingType === 'weight_reps') return `~${formatNumber(Math.round(weightIn(entry.measure, unit)), language)} ${unit}`
    if (loggingType === 'reps') return t('history.reps', { count: entry.measure })
    return formatDistance(entry.measure, language)
  }

  const setText = (entry: WorkoutProgress) => loggedSetText(entry.comparison.best, loggingType, unit, language)
  // Only the estimated one-rep max says more than the best set; the others
  // would repeat it ("1:30 · 1:30")
  const estimated = loggingType === 'weight_reps' && kind === 'plain'
  const fullText = (entry: WorkoutProgress) => (estimated ? `${setText(entry)} · ${measureText(entry)}` : setText(entry))
  const points = [...progress].reverse().map(entry => ({
    label: day.format(new Date(entry.workout.session.started_at)),
    value: estimated ? Math.round(weightIn(entry.measure, unit)) : entry.measure,
    summary: fullText(entry),
  }))
  const repsAtWeight = estimated ? repsAtEachWeight(progress) : []
  const measureName = kind === 'timed' ? t('progress.exercise.measure.timed') : t(`progress.exercise.measure.${loggingType}`)

  return (
    <div className="flex flex-col gap-6">
      {/* Reps done both ways: each its own line, as last time keeps them apart */}
      {kinds.length > 1 && (
        <Tabs value={kind} onValueChange={value => setChosen(value as ProgressKind)}>
          <FillTabsList aria-label={t('progress.exercise.kindLabel')}>
            {kinds.map(value => <FillTabsTrigger key={value} value={value} label={t(`progress.exercise.kind.${value}`)} />)}
          </FillTabsList>
        </Tabs>
      )}

      {progress.length === 0 && <p className="text-muted-foreground">{t('progress.exercise.noneInPeriod')}</p>}

      {best && (
        // The page's subject: the best of the period
        <section aria-labelledby="best-title" className="border-glow flex flex-col gap-1 rounded-3xl p-5 sm:p-6">
          <h2 id="best-title" className="text-xs font-bold tracking-wider text-muted-foreground uppercase">{t('progress.exercise.best')}</h2>
          <p className="font-heading text-2xl font-black tabular-nums sm:text-3xl">{setText(best)}</p>
          <p className="text-sm text-muted-foreground">
            {estimated && (
              <>
                {t('progress.exercise.estimatedMax', { value: measureText(best) })}
                {' '}
                <EstimatedMaxInfo />
                {' · '}
              </>
            )}
            {date.format(new Date(best.workout.session.started_at))}
          </p>
        </section>
      )}

      {progress.length > 1 && (
        <section aria-labelledby="chart-title" className="flex flex-col gap-4 rounded-3xl border bg-card/60 p-5 sm:p-6">
          <div>
            {/* The "i" beside the title, not in it: it would join the section's name */}
            <div className="flex items-center gap-2">
              <h2 id="chart-title" className="font-heading text-lg font-extrabold tracking-tight">{measureName}</h2>
              {estimated && <EstimatedMaxInfo />}
            </div>
            <p className="text-sm text-muted-foreground">{lowerIsBetter(kind) ? t('progress.exercise.lowerIsBetter') : t('progress.exercise.chartHint')}</p>
          </div>
          <Suspense fallback={<Skeleton className="h-52 w-full rounded-2xl" />}>
            <ExerciseChart points={points} />
          </Suspense>
        </section>
      )}

      {repsAtWeight.length > 0 && (
        <section aria-labelledby="reps-at-weight-title" className="flex flex-col gap-3 rounded-3xl border bg-card/60 p-5 sm:p-6">
          <h2 id="reps-at-weight-title" className="font-heading text-lg font-extrabold tracking-tight">{t('progress.exercise.repsAtWeight')}</h2>
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="text-left text-xs font-bold tracking-wider text-muted-foreground uppercase">
                <th scope="col" className="py-1.5 font-bold">{t('progress.exercise.weight')}</th>
                <th scope="col" className="py-1.5 font-bold">{t('progress.exercise.mostReps')}</th>
                <th scope="col" className="py-1.5 text-right font-bold">{t('progress.exercise.firstDone')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {repsAtWeight.map(row => (
                <tr key={row.weightKg}>
                  <td className="py-2 font-semibold">{formatWeight(weightIn(row.weightKg, unit), language, unit)}</td>
                  <td className="py-2">{row.reps}</td>
                  <td className="py-2 text-right text-muted-foreground">{date.format(new Date(row.startedAt))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {progress.length > 0 && (
        <section aria-labelledby="workouts-title" className="flex flex-col gap-3">
          <h2 id="workouts-title" className="font-heading text-lg font-extrabold tracking-tight">{t('progress.exercise.workouts', { count: progress.length })}</h2>
          <ul className="flex flex-col gap-3">
            {progress.map((entry) => {
              const look = VERDICT_LOOK[entry.comparison.verdict]
              const { session } = entry.workout
              return (
                <li key={session.id}>
                  <Link to={`/progress/history/${session.id}`} className="flex flex-col gap-0.5 rounded-2xl border bg-card/60 p-4 transition-colors hover:bg-muted/60">
                    <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <span className="font-semibold">{date.format(new Date(session.started_at))}</span>
                      <span className={cn('flex items-center gap-1.5 text-sm font-semibold', look.className)}>
                        <look.icon aria-hidden="true" className="size-4 shrink-0" />
                        {t(look.key)}
                      </span>
                    </span>
                    {(session.day_name ?? session.plan_name) && (
                      <span className="truncate text-sm text-muted-foreground">{[session.plan_name, session.day_name].filter(Boolean).join(' · ')}</span>
                    )}
                    <span className="text-sm tabular-nums">
                      {fullText(entry)}
                      {entry.volumeKg !== null && entry.volumeKg > 0 && ` · ${t('progress.exercise.volume', { amount: formatWeight(weightIn(entry.volumeKg, unit), language, unit) })}`}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}
