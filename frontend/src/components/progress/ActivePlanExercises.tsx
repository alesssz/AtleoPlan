/*
 * The Exercises tab's first view: the active plan's exercises, day by day as
 * in the plan, each with how its last workout went. What is being trained now,
 * as long as the plan, not as the history; the rest is a tap away.
 */
import { ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { Plan, PlanDay } from '@/api/plans'
import type { DoneExercise } from '@/api/progress'
import { lastVerdict } from './exercise-progress'
import { VerdictMark } from './VerdictMark'

interface ActivePlanExercisesProps {
  plan: Plan
  done: DoneExercise[]
  onShowAll: () => void
}

/** A day's exercises once each, in the plan's order. */
function exercisesOf(day: PlanDay) {
  const seen = new Set<number>()
  return day.items.filter(item => !seen.has(item.exercise_id) && seen.add(item.exercise_id))
}

export function ActivePlanExercises({ plan, done, onShowAll }: ActivePlanExercisesProps) {
  const { t } = useTranslation()
  const byId = new Map(done.map(entry => [entry.exercise.id, entry]))
  const inPlan = new Set(plan.days.flatMap(day => day.items.map(item => item.exercise_id)))
  const others = done.filter(entry => !inPlan.has(entry.exercise.id)).length

  return (
    <div className="@container flex flex-col gap-4">
      <p className="flex justify-between gap-3 px-1 text-xs font-bold tracking-wider text-muted-foreground uppercase">
        <span className="truncate">{t('progress.exercises.planTitle', { plan: plan.name })}</span>
        <span className="shrink-0">{t('progress.exercises.planCount', { count: inPlan.size })}</span>
      </p>

      <div className="grid items-start gap-4 @2xl:grid-cols-2 @4xl:grid-cols-3">
        {plan.days.map(day => (
          <section key={day.id} aria-label={day.name} className="flex flex-col gap-2">
            <h3 className="px-1 text-sm font-bold text-primary">{day.name}</h3>
            <ul className="divide-y divide-border overflow-hidden rounded-2xl border bg-card/60">
              {exercisesOf(day).map((item) => {
                const entry = byId.get(item.exercise_id)
                return (
                  <li key={item.id}>
                    {entry
                      ? (
                          <Link to={`/progress/exercises/${item.exercise_id}`} className="flex min-h-12 items-center gap-3 px-4 py-2.5 transition-colors hover:bg-muted/60">
                            <span className="min-w-0 flex-1 truncate font-semibold">{entry.exercise.name}</span>
                            <VerdictMark verdict={lastVerdict(entry)} />
                          </Link>
                        )
                      : (
                          // Never done: no progress to open yet
                          <span className="flex min-h-12 items-center gap-3 px-4 py-2.5 text-muted-foreground">
                            <span className="min-w-0 flex-1 truncate">{item.exercise.name}</span>
                            <span className="shrink-0 text-xs">{t('progress.exercises.notYet')}</span>
                          </span>
                        )}
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>

      <button type="button" onClick={onShowAll} className="flex min-h-12 items-center justify-between gap-3 rounded-2xl border border-dashed px-4 py-3 text-left font-semibold transition-colors hover:bg-muted/60">
        {others > 0 ? t('progress.exercises.others') : t('progress.exercises.allDone')}
        <span className="flex items-center gap-1 text-sm text-muted-foreground">
          {others > 0 ? others : done.length}
          <ChevronRight aria-hidden="true" className="size-4" />
        </span>
      </button>
    </div>
  )
}
