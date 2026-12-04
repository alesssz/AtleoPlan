/*
 * One past workout (`/progress/history/:id`), read from the server since it
 * may come from another phone; each exercise against the last time it was
 * done before this workout. Edit on the title's row, Delete behind ⋯ (D1.5).
 */
import { ArrowLeft, Ellipsis, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { formatWorkoutWhen } from '@/lib/format'
import { ApiError } from '@/lib/http'
import { shownData } from '@/lib/shown-data'
import type { WorkoutEditedState } from '@/pages/HistoryEditPage'

export function HistoryDetailPage() {
  const { t, i18n } = useTranslation()
  const id = useParams().id ?? ''
  const workout = useSession(id, i18n.language)
  const shown = shownData(workout)

  if (workout.isPending) {
    return (
      <div role="status" className="flex flex-col gap-4">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
        <span className="sr-only">{t('history.loadingOne')}</span>
      </div>
    )
  }

  if (shown === undefined) {
    // Deleted, never sent, or someone else's (403): all "not here" to the user
    const missing = workout.error instanceof ApiError && [403, 404].includes(workout.error.status)
    return (
      <div role="alert" className="flex flex-col items-start gap-4">
        <p>{missing ? t('history.notFound') : t('history.loadError')}</p>
        {missing
          ? <Link to="/progress/history" className="font-semibold text-primary">{t('history.back')}</Link>
          : <Button variant="outline" size="xl" onClick={() => void workout.refetch()}>{t('server.retry')}</Button>}
      </div>
    )
  }

  return <WorkoutDetail data={shown} />
}

interface WorkoutDetailProps {
  data: SessionWithLastSets
}

function WorkoutDetail({ data }: WorkoutDetailProps) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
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
      <Link to="/progress/history" className="mb-4 inline-flex min-h-12 items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft aria-hidden="true" className="size-4" />
        {t('history.back')}
      </Link>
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

        <AlertDialog open={deleting} onOpenChange={setDeleting}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t('summary.deleteTitle')}</AlertDialogTitle>
              <AlertDialogDescription>{t('summary.deleteText')}</AlertDialogDescription>
            </AlertDialogHeader>
            {remove.isError && <FormBanner variant="error">{t('summary.deleteError')}</FormBanner>}
            <AlertDialogFooter>
              <AlertDialogCancel>{t('summary.keep')}</AlertDialogCancel>
              {/* Open until the request is done; Back must not return to a
                  deleted workout */}
              <AlertDialogAction
                variant="destructive"
                pending={remove.isPending}
                onClick={(event) => {
                  event.preventDefault()
                  remove.mutate(undefined, { onSuccess: () => void navigate('/progress/history', { replace: true }) })
                }}
              >
                {t('summary.delete')}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </>
  )
}
