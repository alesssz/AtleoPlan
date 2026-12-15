/*
 * The plan editor's second step: the days (DayTabs: tabs, or a menu for a
 * long plan) with their exercises, and Add on the days' row, for the open
 * day (D1.5: the tabs fill the row up to their actions). The open day lives
 * in the address (`?day=2`, as on the plan's page), owned by PlanEditor.
 *
 * Wide enough, the library is a column on the left instead of Add's window
 * (LibraryColumn). By the step's own width, not the window's: a tablet held
 * sideways loses 240 px to the sidebar's labels and keeps one column.
 */
import { Plus } from 'lucide-react'
import type { Dispatch } from 'react'
import { useTranslation } from 'react-i18next'
import type { Exercise } from '@/api/exercises'
import { DayTabs } from '@/components/plans/DayTabs'
import { Button } from '@/components/ui/button'
import type { WeightUnit } from '@/lib/format'
import { useWiderThan } from '@/lib/useWiderThan'
import { dayName, LIMITS, type DraftAction, type PlanDraft } from '../plan-draft'
import { EditorDay } from './EditorDay'
import { ExercisePicker } from './ExercisePicker'
import { LibraryColumn } from './LibraryColumn'

/** 56rem: a 20rem library, the gap, and a day as wide as a phone's at least. */
const TWO_COLUMNS_WIDTH = 896

interface EditorDaysProps {
  /** The whole draft: its days are the tabs. */
  draft: PlanDraft
  /** The open day's index, from 0. */
  openDay: number
  /** Sends an action to the editor's reducer. */
  dispatch: Dispatch<DraftAction>
  /** The translated error of a field, by its path; undefined when none. */
  errorOf: (path: string) => string | undefined
  /** Whether any error's path starts with this text, such as 'days.1.items.'. */
  hasErrors: (prefix: string) => boolean
  /** The user's weight unit. */
  unit: WeightUnit
  /** Whether the user wants the RPE field (Profile, `show_rpe`). */
  showRpe: boolean
  /** The user's default rest, in seconds. */
  defaultRestSeconds: number
  /** The interface's language. */
  language: string
  /** Opens another day's tab, by the day's index. */
  onOpenDay: (index: number) => void
}

export function EditorDays(props: EditorDaysProps) {
  const { draft, openDay, dispatch, errorOf, hasErrors, unit, showRpe, defaultRestSeconds, language, onOpenDay } = props
  const { t } = useTranslation()
  const [ref, wide] = useWiderThan<HTMLDivElement>(TWO_COLUMNS_WIDTH)
  const full = (draft.days[openDay]?.items.length ?? 0) >= LIMITS.items
  const add = (exercises: Exercise[]) => dispatch({ type: 'addExercises', day: openDay, exercises })

  // Only the exercises' errors: one in the day's name shows in the first step
  const days = draft.days.map((day, index) => ({
    id: day.id,
    name: dayName(day.name, index, t),
    invalid: hasErrors(`days.${index}.items.`),
  }))

  const tabs = (
    <DayTabs
      days={days}
      open={openDay}
      onOpen={onOpenDay}
      label={t('plans.editor.daysLabel')}
      // The days fill the row up to Add, as on the plan's page; on a phone Add
      // goes under them, the whole width, since beside them it cut three days'
      // names short
      rowClassName="flex flex-col gap-3 sm:flex-row sm:items-center"
      pickerClassName="sm:flex-1"
      actions={!wide && (
        <ExercisePicker
          disabled={full}
          onAdd={add}
          trigger={(
            <Button size="xl" variant="outline" disabled={full} aria-label={t('plans.editor.addExercises')} className="shrink-0">
              <Plus aria-hidden="true" />
              <span className="sm:hidden">{t('plans.editor.addExercises')}</span>
              <span className="max-sm:hidden">{t('plans.editor.add')}</span>
            </Button>
          )}
        />
      )}
      panelClassName="pt-4 text-base"
      renderDay={(_, index) => {
        const day = draft.days[index]
        return day && (
          <EditorDay
            day={day}
            dayIndex={index}
            days={draft.days}
            dispatch={dispatch}
            errorOf={errorOf}
            unit={unit}
            showRpe={showRpe}
            defaultRestSeconds={defaultRestSeconds}
            language={language}
          />
        )
      }}
    />
  )

  return (
    <div ref={ref}>
      {wide
        ? (
            <div className="grid grid-cols-[20rem_minmax(0,1fr)] items-start gap-6">
              <LibraryColumn
                dayName={days[openDay]?.name ?? ''}
                inDay={draft.days[openDay]?.items.map(item => item.exercise.id) ?? []}
                full={full}
                onAdd={add}
              />
              {tabs}
            </div>
          )
        : tabs}
    </div>
  )
}
