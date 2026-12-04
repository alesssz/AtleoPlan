import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { Exercise } from '@/api/exercises'
import { Badge } from '@/components/ui/badge'
import { ExerciseThumb } from '@/components/exercises/ExerciseThumb'

interface ExerciseListItemProps {
  exercise: Exercise
}

export function ExerciseListItem({ exercise }: ExerciseListItemProps) {
  const { t } = useTranslation()
  const cover = exercise.photos[0]
  // The API sends the primary muscles first
  const mainMuscle = exercise.muscles.find(muscle => muscle.role === 'primary')

  return (
    <Link
      to={`/exercises/${exercise.id}`}
      className="flex items-center gap-4 rounded-2xl border bg-card/60 p-3 transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <ExerciseThumb photo={cover} size="lg" lazy />

      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{exercise.name}</p>
        {mainMuscle && <p className="truncate text-sm text-muted-foreground">{mainMuscle.name}</p>}
      </div>

      {exercise.is_mine && <Badge>{t('exercises.mine')}</Badge>}
    </Link>
  )
}
