/*
 * Progress's Exercises tab (`/progress/exercises`). With an active plan it
 * opens on the plan's exercises, day by day (ActivePlanExercises); every
 * exercise done is behind "Other exercises done" (`?view=all`), compact and
 * ordered (DoneExercisesList). Without one, that list is the tab. A search
 * looks through every exercise done, whatever the view. The view, the order
 * (`?order=`) and the muscle (`?muscle=`) are in the address, replaced, so a
 * reload or Back from an exercise keeps them.
 */
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, Dumbbell, Play } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import { useHome } from '@/api/home'
import { planQuery } from '@/api/plans'
import { useDoneExercises, type DoneExercise } from '@/api/progress'
import { EmptyState } from '@/components/EmptyState'
import { ExerciseSearchBox } from '@/components/exercises/ExerciseSearchBox'
import { ActivePlanExercises } from '@/components/progress/ActivePlanExercises'
import { DoneExercisesList } from '@/components/progress/DoneExercisesList'
import { DONE_ORDERS, type DoneOrder } from '@/components/progress/exercise-progress'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { shownData } from '@/lib/shown-data'

/** Lower case, without accents: "Panca" finds "pança". */
function folded(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

function matches(entry: DoneExercise, search: string): boolean {
  const wanted = folded(search.trim())
  return [entry.exercise.name, ...entry.exercise.aliases].some(name => folded(name).includes(wanted))
}

export function ProgressExercisesPage() {
  const { t, i18n } = useTranslation()
  const language = i18n.language
  const query = useDoneExercises(language)
  const done = shownData(query)
  const home = useHome()
  const activeId = shownData(home)?.active_plan?.id ?? null
  const planAnswer = useQuery({ ...planQuery(activeId ?? '', language), enabled: activeId !== null })
  const plan = activeId === null ? null : shownData(planAnswer)
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const order: DoneOrder = DONE_ORDERS.find(value => value === searchParams.get('order')) ?? 'frequent'
  const muscle = searchParams.get('muscle')

  /** Replaces the address: Back leaves the tab rather than the choices tried. */
  function setParam(name: string, value: string | null) {
    const next = new URLSearchParams(searchParams)
    if (value === null) next.delete(name)
    else next.set(name, value)
    setSearchParams(next, { replace: true })
  }

  // The plan is waited for only when there is one
  const waiting = query.isPending || home.isPending || (activeId !== null && planAnswer.isPending)
  if (waiting) {
    return (
      <div role="status" className="flex flex-col gap-3">
        {[0, 1, 2].map(row => <Skeleton key={row} className="h-16 w-full rounded-2xl" />)}
        <span className="sr-only">{t('progress.loading')}</span>
      </div>
    )
  }

  if (done === undefined) {
    return (
      <div role="alert" className="flex flex-col items-start gap-4">
        <p>{t('progress.loadError')}</p>
        <Button variant="outline" size="xl" onClick={() => void query.refetch()}>{t('server.retry')}</Button>
      </div>
    )
  }

  if (done.length === 0) {
    return (
      <EmptyState
        icon={Dumbbell}
        title={t('progress.exercises.emptyTitle')}
        description={t('progress.exercises.emptyText')}
        actions={(
          <Button asChild size="xl">
            <Link to="/">
              <Play aria-hidden="true" />
              {t('progress.start')}
            </Link>
          </Button>
        )}
      />
    )
  }

  const searching = search.trim() !== ''
  // A plan that could not be read leaves the list, which needs nothing more
  const planView = !searching && plan && searchParams.get('view') !== 'all'
  const list = (
    <DoneExercisesList
      entries={searching ? done.filter(entry => matches(entry, search)) : done}
      order={order}
      onOrder={value => setParam('order', value === 'frequent' ? null : value)}
      muscle={searching ? null : muscle}
      onMuscle={value => setParam('muscle', value)}
      controls={!searching}
    />
  )

  return (
    <div className="flex flex-col gap-4">
      <ExerciseSearchBox value={search} onChange={setSearch} searching={false} />
      {planView && <ActivePlanExercises plan={plan} done={done} onShowAll={() => setParam('view', 'all')} />}
      {!planView && plan && !searching && (
        <button type="button" onClick={() => setParam('view', null)} className="inline-flex min-h-12 items-center gap-1 self-start text-sm font-semibold text-muted-foreground hover:text-foreground">
          <ChevronLeft aria-hidden="true" className="size-4" />
          {t('progress.exercises.backToPlan', { plan: plan.name })}
        </button>
      )}
      {!planView && list}
    </div>
  )
}
