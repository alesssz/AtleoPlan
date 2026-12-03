/*
 * An exercise's progress (`/progress/exercises/:id`), opened from Progress's
 * Exercises tab or from the exercise's own page: its name, the period in the
 * address (`?period=3m`, three months when none), then ExerciseProgressView.
 */
import { ArrowLeft } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams, useSearchParams } from 'react-router'
import { useCurrentUser } from '@/api/auth'
import { useExercise } from '@/api/exercises'
import { useExerciseSets } from '@/api/progress'
import { FillTabsList, FillTabsTrigger } from '@/components/FillTabs'
import { PageHeader } from '@/components/PageHeader'
import { ExerciseProgressView } from '@/components/progress/ExerciseProgressView'
import { PERIODS, periodStart, type Period } from '@/components/progress/exercise-progress'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs } from '@/components/ui/tabs'
import { ApiError } from '@/lib/http'
import { shownData } from '@/lib/shown-data'

const DEFAULT_PERIOD: Period = '3m'

function periodFrom(value: string | null): Period {
  return PERIODS.find(period => period === value) ?? DEFAULT_PERIOD
}

export function ExerciseProgressPage() {
  const { t, i18n } = useTranslation()
  const id = Number(useParams().id)
  const [searchParams, setSearchParams] = useSearchParams()
  const period = periodFrom(searchParams.get('period'))
  // Once: the period's start must not move at every render, or the query would
  const [today] = useState(() => new Date())
  const from = useMemo(() => periodStart(period, today), [period, today])
  const exercise = useExercise(id, i18n.language)
  const shownExercise = shownData(exercise)
  const sets = useExerciseSets(id, from)
  const workouts = shownData(sets)
  const unit = useCurrentUser().data?.weight_unit ?? 'kg'

  /** Replaces the address: Back leaves the page rather than the periods tried. */
  function choosePeriod(value: string) {
    const next = periodFrom(value)
    setSearchParams(next === DEFAULT_PERIOD ? {} : { period: next }, { replace: true })
  }

  const missing = exercise.error instanceof ApiError && [403, 404].includes(exercise.error.status)

  return (
    <>
      <Link to="/progress/exercises" className="mb-4 inline-flex min-h-12 items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft aria-hidden="true" className="size-4" />
        {t('progress.exercises.back')}
      </Link>

      {exercise.isPending && <Skeleton className="mb-6 h-9 w-2/3" />}
      {shownExercise && (
        <PageHeader
          title={shownExercise.name}
          actions={(
            <Button asChild variant="outline" size="xl">
              <Link to={`/exercises/${id}`}>{t('progress.exercise.aboutIt')}</Link>
            </Button>
          )}
        />
      )}

      {missing && <p role="alert">{t('exercises.detail.notFound')}</p>}

      {!missing && (
        <div className="flex flex-col gap-6">
          <Tabs value={period} onValueChange={choosePeriod}>
            <FillTabsList aria-label={t('progress.exercise.periodLabel')}>
              {PERIODS.map(value => <FillTabsTrigger key={value} value={value} label={t(`progress.exercise.period.${value}`)} />)}
            </FillTabsList>
          </Tabs>

          {(sets.isPending || exercise.isPending) && (
            <div role="status" className="flex flex-col gap-6">
              <Skeleton className="h-28 w-full rounded-3xl" />
              <Skeleton className="h-64 w-full rounded-3xl" />
              <span className="sr-only">{t('progress.loading')}</span>
            </div>
          )}

          {!sets.isPending && !exercise.isPending && (workouts === undefined || shownExercise === undefined) && (
            <div role="alert" className="flex flex-col items-start gap-4">
              <p>{t('progress.loadError')}</p>
              <Button variant="outline" size="xl" onClick={() => void Promise.all([sets.refetch(), exercise.refetch()])}>{t('server.retry')}</Button>
            </div>
          )}

          {workouts && shownExercise && (
            <ExerciseProgressView loggingType={shownExercise.logging_type} workouts={workouts} unit={unit} />
          )}
        </div>
      )}
    </>
  )
}
