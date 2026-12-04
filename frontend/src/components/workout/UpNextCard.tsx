/*
 * Up next, under the sets: a reminder, so the next machine can be got ready
 * during the rest. Not a button: moving on is the bottom bar's job, and a
 * second way out mid-screen invites mis-taps.
 */
import { useTranslation } from 'react-i18next'
import type { WorkoutExercise } from './workout-session'
import { ExerciseThumb } from '@/components/exercises/ExerciseThumb'

interface UpNextCardProps {
  item: WorkoutExercise
  /** What the plan asks of it, "3 × 12 · 60 s"; null for an exercise added on the way. */
  summary: string | null
}

export function UpNextCard({ item, summary }: UpNextCardProps) {
  const { t } = useTranslation()
  const cover = item.exercise.photos[0]

  return (
    // Dashed and without hover: a note, not something to tap
    <aside aria-label={t('workout.upNext')} className="mt-6 flex items-center gap-3 rounded-2xl border border-dashed p-3">
      <ExerciseThumb photo={cover} size="md" />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold tracking-wider text-muted-foreground uppercase">{t('workout.upNext')}</p>
        <p className="truncate font-semibold">{item.exercise.name}</p>
        {summary && <p className="truncate text-sm text-muted-foreground tabular-nums">{summary}</p>}
      </div>
    </aside>
  )
}
