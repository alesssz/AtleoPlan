/*
 * Editing a past workout (`/progress/history/:id/edit`): its sets' values, a
 * forgotten set added or one too many removed, the feeling and the notes. The
 * whole workout is saved again (PUT replaces it) through the queue, as the
 * summary does, so a change made offline waits for the network; the page it
 * returns to shows it at once.
 */
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Dumbbell, Plus, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import { useCurrentUser } from '@/api/auth'
import { homeKeys } from '@/api/home'
import { sessionKeys, useSession, type SessionDetail, type SessionWithLastSets } from '@/api/sessions'
import { FeelingPicker } from '@/components/history/FeelingPicker'
import { addedSet, editedDetail, editFrom, editProblems, editToInput, MAX_SETS, withPending, type EditExercise, type WorkoutEdit } from '@/components/history/workout-edit'
import { FormActions } from '@/components/FormActions'
import { FormBanner } from '@/components/FormBanner'
import { PageHeader } from '@/components/PageHeader'
import { SetTypeSelect } from '@/components/plans/SetTypeSelect'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { addPending } from '@/components/workout/session-storage'
import { fieldsFor } from '@/components/workout/set-fields'
import { setNumbers, type SetField } from '@/components/workout/workout-session'
import { formatWorkoutWhen, type WeightUnit } from '@/lib/format'
import { ApiError } from '@/lib/http'
import { sendPendingSessions } from '@/lib/pending-sessions'
import { shownData } from '@/lib/shown-data'

/** What the workout's page is told after a save, in the navigation state. */
export interface WorkoutEditedState {
  edited: 'saved' | 'queued' | 'refused'
}

export function HistoryEditPage() {
  const { t, i18n } = useTranslation()
  const id = useParams().id ?? ''
  const workout = useSession(id, i18n.language)
  const shown = shownData(workout)
  const { data: user } = useCurrentUser()

  if (workout.isPending || !user) {
    return (
      <div role="status" className="flex flex-col gap-4">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-48 w-full rounded-2xl" />
        <span className="sr-only">{t('history.loadingOne')}</span>
      </div>
    )
  }

  if (shown === undefined) {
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

  // Keyed: another workout's page starts from its own values
  return <WorkoutEditor key={shown.session.id} session={withPending(shown.session)} unit={user.weight_unit} />
}

interface WorkoutEditorProps {
  session: SessionDetail
  unit: WeightUnit
}

function WorkoutEditor({ session, unit }: WorkoutEditorProps) {
  const { t, i18n } = useTranslation()
  const language = i18n.language
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [edit, setEdit] = useState<WorkoutEdit>(() => editFrom(session, unit, language))
  // Fields are marked once Save has been tried, not while typing
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const problems = editProblems(edit, unit)
  const back = `/progress/history/${session.id}`
  const when = formatWorkoutWhen(new Date(session.started_at), session.finished_at ? new Date(session.finished_at) : null, language)

  function changeExercise(index: number, change: (item: EditExercise) => EditExercise) {
    setEdit(current => ({ ...current, exercises: current.exercises.map((item, at) => (at === index ? change(item) : item)) }))
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    setTried(true)
    if (problems.size > 0) return
    setBusy(true)
    const input = editToInput(session, edit, unit)
    addPending(session.id, input)
    // Shown at once, the network or not
    queryClient.setQueryData<SessionWithLastSets>(sessionKeys.detail(session.id, language), old => old && { ...old, session: editedDetail(old.session, input) })
    const report = await sendPendingSessions()
    const sent = report.sent.includes(session.id)
    // Only once the server has it: read sooner, it would answer the old workout
    if (sent) {
      void queryClient.invalidateQueries({ queryKey: sessionKeys.all })
      void queryClient.invalidateQueries({ queryKey: homeKeys.all })
    }
    const edited = sent ? 'saved' : report.refused.some(entry => entry.id === session.id) ? 'refused' : 'queued'
    void navigate(back, { replace: true, state: { edited } satisfies WorkoutEditedState })
  }

  return (
    <form onSubmit={event => void save(event)} noValidate>
      <Link to={back} className="mb-4 inline-flex min-h-12 items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft aria-hidden="true" className="size-4" />
        {session.day_name ?? t('workout.free')}
      </Link>
      <PageHeader eyebrow={when} title={t('history.edit.title')} description={session.day_name ?? t('workout.free')} />

      <div className="flex flex-col gap-8">
        {tried && problems.size > 0 && <FormBanner variant="error">{t('plans.editor.invalid')}</FormBanner>}

        <section aria-labelledby="edit-exercises" className="flex flex-col gap-4">
          <h2 id="edit-exercises" className="font-heading text-lg font-extrabold tracking-tight">{t('history.exercisesTitle')}</h2>
          {edit.exercises.map((item, index) => (
            <ExerciseSets
              key={item.id}
              item={item}
              unit={unit}
              problems={tried ? problems : new Set()}
              onChange={change => changeExercise(index, change)}
              onAdd={() => changeExercise(index, current => ({ ...current, sets: [...current.sets, addedSet(current, session)] }))}
            />
          ))}
        </section>

        <FeelingPicker value={edit.feeling} onChange={feeling => setEdit(current => ({ ...current, feeling }))} />

        <div className="flex flex-col gap-2">
          <Label htmlFor="edit-notes">{t('summary.notesLabel')}</Label>
          <Textarea
            id="edit-notes"
            rows={4}
            maxLength={2000}
            value={edit.notes}
            placeholder={t('summary.notesPlaceholder')}
            onChange={event => setEdit(current => ({ ...current, notes: event.target.value }))}
            className="rounded-xl"
          />
        </div>

        <FormActions>
          <Button asChild size="xl" variant="outline">
            <Link to={back}>{t('history.edit.cancel')}</Link>
          </Button>
          <Button type="submit" size="xl" pending={busy}>{t('summary.save')}</Button>
        </FormActions>
      </div>
    </form>
  )
}

interface ExerciseSetsProps {
  item: EditExercise
  unit: WeightUnit
  /** `setId.field` of the fields that cannot be saved. */
  problems: Set<string>
  onChange: (change: (item: EditExercise) => EditExercise) => void
  onAdd: () => void
}

/**
 * One exercise's sets, drawn as workout mode draws them (SetHeader, SetRow):
 * the photo and the name, small capital titles, a row per set with its type
 * and its values centred in large fields, typed here rather than stepped,
 * and the bin where workout mode has ✓; Add a set the row's whole width.
 */
function ExerciseSets({ item, unit, problems, onChange, onAdd }: ExerciseSetsProps) {
  const { t } = useTranslation()
  const fields = fieldsFor(item.exercise.logging_type, unit, t, item.forTime)
  // A race's weight was not shown in workout mode, but may be corrected here
  const shown = item.forTime ? [fieldsFor(item.exercise.logging_type, unit, t)[0]!, ...fields] : fields
  const numbers = setNumbers(item.sets)
  const titleId = `exercise-${item.id}`
  const cover = item.exercise.photos[0]

  function setValue(setId: string, field: SetField, value: string) {
    onChange(current => ({ ...current, sets: current.sets.map(set => (set.id === setId ? { ...set, [field]: value } : set)) }))
  }

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3 rounded-3xl border bg-card/60 p-4 sm:p-5">
      <div className="flex items-center gap-4">
        {cover
          ? <img src={cover.thumb_url} alt="" className="size-14 shrink-0 rounded-2xl bg-muted object-cover" />
          : <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-2xl bg-muted"><Dumbbell className="size-6 text-muted-foreground" /></span>}
        <div className="min-w-0">
          <h3 id={titleId} className="font-heading text-lg font-extrabold">{item.exercise.name}</h3>
          <p className="text-sm text-muted-foreground">
            {item.sets.length === 0 ? t('history.skipped') : t('history.sets', { count: item.sets.length })}
          </p>
        </div>
      </div>

      {item.sets.length > 0 && (
        <div role="table" aria-labelledby={titleId}>
          {/* Hidden from screen readers, which hear each field's own name */}
          <div role="row" aria-hidden="true" className="mb-2 flex items-center gap-2 px-1 text-xs font-bold tracking-wider text-muted-foreground uppercase sm:gap-3">
            <span className="w-12 shrink-0 text-center">{t('workout.colSet')}</span>
            {shown.map(spec => (
              <span key={spec.field} className="min-w-0 flex-1 text-center">{spec.field === 'seconds' ? t('workout.colSeconds') : spec.label}</span>
            ))}
            <span className="w-12 shrink-0" />
          </div>
          <div className="flex flex-col gap-2 sm:gap-3">
            {item.sets.map((set, index) => {
              const number = numbers[index]!
              const name = number.warmUp ? t('workout.warmUpName', { number: number.number }) : t('workout.setName', { number: number.number })
              return (
                <div key={set.id} role="row" className="flex items-center gap-2 rounded-xl p-1 sm:gap-3">
                  <span role="cell" className="w-12 shrink-0">
                    <SetTypeSelect
                      value={set.set_type}
                      onChange={type => onChange(current => ({ ...current, sets: current.sets.map(entry => (entry.id === set.id ? { ...entry, set_type: type } : entry)) }))}
                      number={number.number}
                      label={t('workout.typeButton', { name, type: t(`plans.editor.setTypes.${set.set_type}`) })}
                      variant="ghost"
                    />
                  </span>
                  {shown.map((spec) => {
                    const invalid = problems.has(`${set.id}.${spec.field}`)
                    return (
                      <span key={spec.field} role="cell" className="min-w-0 flex-1">
                        <input
                          inputMode={spec.inputMode}
                          value={set[spec.field]}
                          placeholder={spec.placeholder}
                          aria-label={`${name}, ${spec.spoken}`}
                          aria-invalid={invalid || undefined}
                          onChange={event => setValue(set.id, spec.field, event.target.value)}
                          className="h-12 w-full min-w-0 rounded-xl border border-input bg-transparent px-2 text-center text-lg font-semibold tabular-nums transition-colors outline-none placeholder:text-muted-foreground hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30 dark:hover:bg-input/50"
                        />
                      </span>
                    )
                  })}
                  <span role="cell" className="w-12 shrink-0">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xl"
                      aria-label={t('history.edit.removeSet', { name })}
                      onClick={() => onChange(current => ({ ...current, sets: current.sets.filter(entry => entry.id !== set.id) }))}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* As workout mode's: it copies the last set's values */}
      <Button type="button" variant="outline" size="xl" className="w-full" disabled={item.sets.length >= MAX_SETS} onClick={onAdd}>
        <Plus aria-hidden="true" />
        {t('plans.editor.addSet')}
      </Button>
    </section>
  )
}
