import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { PlanItem } from '@/api/plans'
import { itemSummary, warmUpCount } from '@/components/plans/plan-format'
import { SummaryParts } from '@/components/plans/SummaryParts'
import type { WeightUnit } from '@/lib/format'
import { ExerciseThumb } from '@/components/exercises/ExerciseThumb'

interface PlanItemRowProps {
  /** The exercise of the plan, with its sets. */
  item: PlanItem
  /** The user's weight unit. */
  weightUnit: WeightUnit
  /** The user's rest, for an exercise that sets none, in seconds. */
  defaultRestSeconds: number
}

export function PlanItemRow({ item, weightUnit, defaultRestSeconds }: PlanItemRowProps) {
  const { t, i18n } = useTranslation()
  const cover = item.exercise.photos[0]
  const warmUps = warmUpCount(item.sets)

  return (
    <div className="flex gap-4 py-3">
      <ExerciseThumb photo={cover} size="md" lazy />

      <div className="min-w-0 flex-1">
        <Link to={`/exercises/${item.exercise_id}`} className="font-semibold hover:text-primary">
          {item.exercise.name}
        </Link>
        <p className="text-sm text-muted-foreground tabular-nums">
          <SummaryParts text={itemSummary(item, { language: i18n.language, weightUnit, defaultRestSeconds, t })} />
          {warmUps > 0 && <span className="ml-2 font-semibold text-foreground/80">{t('plans.detail.warmUps', { count: warmUps })}</span>}
        </p>
        {item.notes && <p className="mt-1 text-sm whitespace-pre-line italic">{item.notes}</p>}
      </div>
    </div>
  )
}
