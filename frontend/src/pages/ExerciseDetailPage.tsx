/*
 * One exercise (`/exercises/:id`): Add to plan on every one, Edit and Delete
 * on the user's own, Duplicate as mine on a public one.
 */
import { Copy, ExternalLink, Pencil, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import { useDeleteExercise, useDuplicateExercise, useExercise, type Exercise } from '@/api/exercises'
import { AddToPlanButton } from '@/components/exercises/AddToPlanButton'
import { ExercisePhotos } from '@/components/exercises/ExercisePhotos'
import { ExerciseHistorySection } from '@/components/progress/ExerciseHistorySection'
import { MuscleChips } from '@/components/exercises/MuscleChips'
import { FormBanner } from '@/components/FormBanner'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { LoadError } from '@/components/LoadError'
import { Loading } from '@/components/Loading'
import { BackLink } from '@/components/BackLink'
import { ConfirmDeleteDialog } from '@/components/ConfirmDeleteDialog'
import { shownData } from '@/lib/shown-data'

export function ExerciseDetailPage() {
  const { t, i18n } = useTranslation()
  const id = Number(useParams().id)
  const exercise = useExercise(id, i18n.language)
  const shown = shownData(exercise)

  if (exercise.isPending) {
    return (
      <Loading label={t('exercises.loading')}>
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="aspect-8/3 w-full rounded-2xl" />
      </Loading>
    )
  }

  if (shown === undefined) {
    return <LoadError message={t('exercises.loadError')} query={exercise} notFound={{ message: t('exercises.detail.notFound'), to: '/exercises', label: t('exercises.detail.back') }} />
  }

  return <ExerciseDetail exercise={shown} />
}

interface ExerciseDetailProps {
  exercise: Exercise
}

function ExerciseDetail({ exercise }: ExerciseDetailProps) {
  const { t } = useTranslation()
  const primary = exercise.muscles.filter(muscle => muscle.role === 'primary')
  const secondary = exercise.muscles.filter(muscle => muscle.role === 'secondary')

  return (
    <>
      {/* The plain list; the browser's Back returns to it with its filters */}
      <BackLink to="/exercises">{t('exercises.detail.back')}</BackLink>

      {/* No eyebrow: the navigation already names the section */}
      <PageHeader title={exercise.name} />

      <div className="flex flex-col gap-8">
        {exercise.is_mine && (
          <div className="flex flex-wrap items-center gap-3">
            <Badge>{t('exercises.mine')}</Badge>
            <AddToPlanButton exercise={exercise} />
            <Button asChild variant="outline" size="xl">
              <Link to={`/exercises/${exercise.id}/edit`}>
                <Pencil aria-hidden="true" />
                {t('exercises.detail.edit')}
              </Link>
            </Button>
            <DeleteExerciseButton exercise={exercise} />
          </div>
        )}

        {!exercise.is_mine && (
          // Top: Duplicate's error opens under it
          <div className="flex flex-wrap items-start gap-3">
            <AddToPlanButton exercise={exercise} />
            <DuplicateExerciseButton exercise={exercise} />
          </div>
        )}

        <ExercisePhotos photos={exercise.photos} name={exercise.name} />

        {/* What the exercise is: the page's one glowing card */}
        <dl className="border-glow grid gap-x-8 gap-y-4 rounded-3xl p-6 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-muted-foreground">{t('exercises.detail.equipment')}</dt>
            <dd className="font-semibold">{exercise.equipment?.name ?? t('exercises.detail.noEquipment')}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">{t('exercises.detail.loggingType')}</dt>
            <dd className="font-semibold">{t(`exercises.logging.${exercise.logging_type}`)}</dd>
          </div>
          {primary.length > 0 && (
            <div>
              <dt className="text-sm text-muted-foreground">{t('exercises.detail.primaryMuscles')}</dt>
              <dd className="mt-1"><MuscleChips names={primary.map(muscle => muscle.name)} strong /></dd>
            </div>
          )}
          {secondary.length > 0 && (
            <div>
              <dt className="text-sm text-muted-foreground">{t('exercises.detail.secondaryMuscles')}</dt>
              <dd className="mt-1"><MuscleChips names={secondary.map(muscle => muscle.name)} /></dd>
            </div>
          )}
        </dl>

        <ExerciseHistorySection exercise={exercise} />

        {exercise.instructions.length > 0 && (
          <section aria-labelledby="instructions-title">
            <h2 id="instructions-title" className="mb-3 font-heading text-lg font-extrabold tracking-tight">{t('exercises.detail.instructions')}</h2>
            <ol className="flex list-decimal flex-col gap-2 pl-5 marker:font-bold marker:text-primary">
              {exercise.instructions.map((step, index) => <li key={index}>{step}</li>)}
            </ol>
          </section>
        )}

        {exercise.description && (
          <section aria-labelledby="description-title">
            <h2 id="description-title" className="mb-3 font-heading text-lg font-extrabold tracking-tight">{t('exercises.detail.description')}</h2>
            {/* Keeps the line breaks the user typed */}
            <p className="whitespace-pre-line">{exercise.description}</p>
          </section>
        )}

        {exercise.youtube_url && (
          <a href={exercise.youtube_url} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center gap-2 self-start font-semibold text-primary">
            <ExternalLink aria-hidden="true" className="size-4" />
            {t('exercises.detail.video')}
          </a>
        )}
      </div>
    </>
  )
}

interface DuplicateExerciseButtonProps {
  exercise: Exercise
}

/**
 * Duplicate as mine: asks the server for a copy, photos included, then opens
 * the copy's editor. Back from the editor returns to the public exercise.
 */
function DuplicateExerciseButton({ exercise }: DuplicateExerciseButtonProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const duplicate = useDuplicateExercise(exercise.id)

  return (
    <div className="flex flex-col items-start gap-3">
      <Button
        variant="outline"
        size="xl"
        pending={duplicate.isPending}
        onClick={() => duplicate.mutate(undefined, { onSuccess: copy => void navigate(`/exercises/${copy.id}/edit`) })}
      >
        <Copy aria-hidden="true" />
        {t('exercises.detail.duplicate')}
      </Button>
      {duplicate.isError && <FormBanner variant="error">{t('exercises.detail.duplicateError')}</FormBanner>}
    </div>
  )
}

interface DeleteExerciseButtonProps {
  exercise: Exercise
}

/** Delete, behind a confirmation: it cannot be undone from the app. */
function DeleteExerciseButton({ exercise }: DeleteExerciseButtonProps) {
  const { t } = useTranslation()
  const remove = useDeleteExercise(exercise.id)

  return (
    <ConfirmDeleteDialog
      trigger={(
        <Button variant="destructive" size="xl">
          <Trash2 aria-hidden="true" />
          {t('exercises.detail.delete')}
        </Button>
      )}
      title={t('exercises.detail.deleteTitle', { name: exercise.name })}
      description={t('exercises.detail.deleteText')}
      errorText={t('exercises.detail.deleteError')}
      cancelLabel={t('exercises.detail.cancel')}
      confirmLabel={t('exercises.detail.delete')}
      mutation={remove}
      leaveTo="/exercises"
    />
  )
}
