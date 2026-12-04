/*
 * One past workout (`/progress/history/:id`), read from the server since it
 * may come from another phone; each exercise against the last time it was
 * done before this workout. Edit on the title's row, Delete behind ⋯ (D1.5).
 */
import { Ellipsis, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useParams } from 'react-router'
import { useCurrentUser } from '@/api/auth'
import { useDeleteSession, useSession, type SessionWithLastSets } from '@/api/sessions'
import { FormBanner } from '@/components/FormBanner'
import { feelingName } from '@/components/history/feeling'
import { SessionExercises } from '@/components/history/SessionExercises'
import { compareWorkout, countVerdicts } from '@/components/history/compare'
import { BrokenRecords } from '@/components/history/BrokenRecords'
import { ComparisonSummary } from '@/components/history/ComparisonSummary'
import { sessionTotals } from '@/components/history/totals'
import { withPending } from '@/components/history/workout-edit'
import { WorkoutStats } from '@/components/history/WorkoutStats'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { LoadError } from '@/components/LoadError'
import { Loading } from '@/components/Loading'
import { BackLink } from '@/components/BackLink'
import { ConfirmDeleteDialog } from '@/components/ConfirmDeleteDialog'
import { formatWorkoutWhen } from '@/lib/format'
import { shownData } from '@/lib/shown-data'
import type { WorkoutEditedState } from '@/pages/HistoryEditPage'

export function HistoryDetailPage() {
  const { t, i18n } = useTranslation()
  const id = useParams().id ?? ''
  const workout = useSession(id, i18n.language)
  const shown = shownData(workout)

  if (workout.isPending) {
    return (
      <Loading label={t('history.loadingOne')}>
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </Loading>
    )
  }

  if (shown === undefined) {
    // Deleted, never sent, or someone else's: all "not here" to the user
    return <LoadError message={t('history.loadError')} query={workout} notFound={{ message: t('history.notFound'), to: '/progress/history', label: t('history.back') }} />
  }

  return <WorkoutDetail data={shown} />
}

interface WorkoutDetailProps {
  data: SessionWithLastSets
}

function WorkoutDetail({ data }: WorkoutDetailProps) {
  const { t, i18n } = useTranslation()
  const { data: user } = useCurrentUser()
  const unit = user?.weight_unit ?? 'kg'
  const { lastSets } = data
  const session = withPending(data.session)
  const remove = useDeleteSession(session.id)
  const [deleting, setDeleting] = useState(false)
  const edited = (useLocation().state as Partial<WorkoutEditedState> | null)?.edited
  const totals = sessionTotals(session)
  const comparisons = compareWorkout(session.exercises, lastSets)
  const started = new Date(session.started_at)
  const when = formatWorkoutWhen(started, session.finished_at ? new Date(session.finished_at) : null, i18n.language)

  return (
    <>
      <BackLink to="/progress/history">{t('history.back')}</BackLink>
      {/* The date and the times: what the title, the day's name, does not say */}
      <PageHeader
        eyebrow={when}
        title={session.day_name ?? t('workout.free')}
        description={session.plan_name ?? undefined}
        actions={(
          <>
            <Button asChild variant="outline" size="xl">
              <Link to={`/progress/history/${session.id}/edit`}>
                <Pencil aria-hidden="true" />
                {t('history.edit.button')}
              </Link>
            </Button>
            {/* Not modal: the dialog it opens is */}
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon-xl" aria-label={t('plans.detail.more')}>
                  <Ellipsis aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem destructive onSelect={() => setDeleting(true)}>
                  <Trash2 aria-hidden="true" />
                  {t('summary.delete')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        )}
      />

      <div className="flex flex-col gap-8">
        {edited === 'saved' && <FormBanner variant="success">{t('history.edited.saved')}</FormBanner>}
        {edited === 'queued' && <FormBanner variant="success">{t('history.edited.queued')}</FormBanner>}
        {edited === 'refused' && <FormBanner variant="error">{t('history.edited.refused')}</FormBanner>}
        {/* How it went: the page's one glowing card, as in the summary */}
        <section aria-labelledby="workout-numbers" className="border-glow flex flex-col gap-4 rounded-3xl p-4 sm:p-6">
          <h2 id="workout-numbers" className="sr-only">{t('summary.numbersTitle')}</h2>
          <WorkoutStats totals={totals} />
          <ComparisonSummary count={countVerdicts(comparisons)} />
          <BrokenRecords
            unit={unit}
            records={data.records.flatMap((record) => {
              const exercise = session.exercises.find(item => item.exercise_id === record.exercise_id)?.exercise
              return exercise ? [{ ...record, exercise }] : []
            })}
          />
        </section>

        {(session.feeling || session.notes) && (
          <section aria-labelledby="workout-notes" className="flex flex-col gap-2 rounded-2xl border bg-card/60 p-5">
            <h2 id="workout-notes" className="sr-only">{t('summary.notesLabel')}</h2>
            {session.feeling && (
              <p className="font-semibold">{t('history.felt', { feeling: feelingName(session.feeling, t), value: session.feeling })}</p>
            )}
            {session.notes && <p className="whitespace-pre-line text-muted-foreground">{session.notes}</p>}
          </section>
        )}

        <section aria-labelledby="workout-exercises">
          <h2 id="workout-exercises" className="mb-3 font-heading text-lg font-extrabold tracking-tight">{t('history.exercisesTitle')}</h2>
          <SessionExercises exercises={session.exercises} comparisons={comparisons} unit={unit} />
        </section>

        <ConfirmDeleteDialog
          open={deleting}
          onOpenChange={setDeleting}
          title={t('summary.deleteTitle')}
          description={t('summary.deleteText')}
          errorText={t('summary.deleteError')}
          cancelLabel={t('summary.keep')}
          confirmLabel={t('summary.delete')}
          mutation={remove}
          leaveTo="/progress/history"
        />
      </div>
    </>
  )
}
