/*
 * "My history" on an exercise's page (D1.4.4): the best set ever, the last
 * workouts with it, each against the one before, and the way to its whole
 * progress. The same data and rules as ExerciseProgressView, every workout
 * read.
 */
import { ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useCurrentUser } from '@/api/auth'
import type { Exercise } from '@/api/exercises'
import { useExerciseSets } from '@/api/progress'
import { VERDICT_LOOK } from '@/components/history/verdict-look'
import { Skeleton } from '@/components/ui/skeleton'
import { loggedSetText } from '@/components/workout/set-text'
import { shownData } from '@/lib/shown-data'
import { cn } from '@/lib/utils'
import { bestOf, kindsOf, progressOf } from './exercise-progress'

const LATEST = 3

export function ExerciseHistorySection({ exercise }: { exercise: Exercise }) {
  const { t, i18n } = useTranslation()
  const language = i18n.language
  const query = useExerciseSets(exercise.id, null)
  const workouts = shownData(query)
  const unit = useCurrentUser().data?.weight_unit ?? 'kg'
  const loggingType = exercise.logging_type
  const date = new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', year: 'numeric' })
  // The first kind: reps done for time have their own line on the progress page
  const progress = workouts ? progressOf(workouts, loggingType, kindsOf(workouts, loggingType)[0] ?? 'plain') : []
  const best = bestOf(progress, loggingType)

  return (
    <section aria-labelledby="my-history-title" className="flex flex-col gap-3">
      <h2 id="my-history-title" className="font-heading text-lg font-extrabold tracking-tight">{t('progress.exercise.myHistory')}</h2>

      {query.isPending && <Skeleton className="h-28 w-full rounded-2xl" />}
      {!query.isPending && workouts === undefined && <p role="alert" className="text-sm">{t('progress.loadError')}</p>}
      {workouts !== undefined && progress.length === 0 && <p className="text-muted-foreground">{t('progress.exercise.notDoneYet')}</p>}

      {best && (
        <div className="flex flex-col gap-3 rounded-3xl border bg-card/60 p-5 sm:p-6">
          <p>
            <span className="block text-xs font-bold tracking-wider text-muted-foreground uppercase">{t('progress.exercise.bestEver')}</span>
            <span className="font-heading text-xl font-black tabular-nums">{loggedSetText(best.comparison.best, loggingType, unit, language)}</span>
            <span className="ml-2 text-sm text-muted-foreground">{date.format(new Date(best.workout.session.started_at))}</span>
          </p>
          <ul className="flex flex-col divide-y divide-border">
            {progress.slice(0, LATEST).map((entry) => {
              const look = VERDICT_LOOK[entry.comparison.verdict]
              return (
                <li key={entry.workout.session.id} className="flex flex-wrap items-baseline justify-between gap-x-3 py-2 text-sm">
                  <span className="tabular-nums">
                    <span className="font-semibold">{date.format(new Date(entry.workout.session.started_at))}</span>
                    {` · ${loggedSetText(entry.comparison.best, loggingType, unit, language)}`}
                  </span>
                  <span className={cn('flex items-center gap-1.5 font-semibold', look.className)}>
                    <look.icon aria-hidden="true" className="size-4 shrink-0" />
                    {t(look.key)}
                  </span>
                </li>
              )
            })}
          </ul>
          <Link to={`/progress/exercises/${exercise.id}`} className="inline-flex min-h-12 items-center gap-1 self-start font-semibold text-primary">
            {t('progress.exercise.allProgress', { count: progress.length })}
            <ChevronRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      )}
    </section>
  )
}
