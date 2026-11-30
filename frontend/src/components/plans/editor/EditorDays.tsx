/*
 * The plan editor's second step: the days (DayTabs: tabs, or a menu for a
 * long plan) with their exercises, and Add on the days' row, for the open
 * day (D1.5: the tabs fill the row up to their actions). The open day lives
 * in the address (`?day=2`, as on the plan's page), owned by PlanEditor.
 */
import { Plus } from 'lucide-react'
import type { Dispatch } from 'react'
import { useTranslation } from 'react-i18next'
import { DayTabs } from '@/components/plans/DayTabs'
import { Button } from '@/components/ui/button'
import type { WeightUnit } from '@/lib/format'
import { dayLetter, LIMITS, type DraftAction, type PlanDraft } from '../plan-draft'
import { EditorDay } from './EditorDay'
import { ExercisePicker } from './ExercisePicker'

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
  const full = (draft.days[openDay]?.items.length ?? 0) >= LIMITS.items

  // Only the exercises' errors: one in the day's name shows in the first step
  const days = draft.days.map((day, index) => ({
    id: day.id,
    name: day.name.trim() || t('plans.editor.defaultDayName', { letter: dayLetter(index) }),
    invalid: hasErrors(`days.${index}.items.`),
  }))

  return (
    <DayTabs
      days={days}
      open={openDay}
      onOpen={onOpenDay}
      label={t('plans.editor.daysLabel')}
      rowClassName="flex items-center gap-3"
      pickerClassName="flex-1"
      // Its name beside the icon from 640 px; on a phone the icon, named for
      // screen readers
      actions={(
        <ExercisePicker
          disabled={full}
          onAdd={exercises => dispatch({ type: 'addExercises', day: openDay, exercises })}
          trigger={(
            <Button size="xl" variant="outline" disabled={full} aria-label={t('plans.editor.addExercises')} className="shrink-0 max-sm:w-12 max-sm:px-0">
              <Plus aria-hidden="true" />
              <span className="max-sm:sr-only">{t('plans.editor.add')}</span>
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
}
