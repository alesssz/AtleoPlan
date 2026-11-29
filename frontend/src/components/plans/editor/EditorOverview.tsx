/*
 * The plan editor's first step: the plan's details, its duration, its number
 * of days and their names. Both steps share one draft, so moving between them
 * loses nothing.
 */
import { ArrowRight } from 'lucide-react'
import { useId, useState, type Dispatch, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { FormField } from '@/components/FormField'
import { FormSection } from '@/components/FormSection'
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
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { LIMITS, MAX_DURATION_WEEKS, dayLetter, type DraftAction, type PlanDraft } from '../plan-draft'

interface EditorOverviewProps {
  /** The whole draft: this step shows the plan's fields and its days' names. */
  draft: PlanDraft
  /** Sends an action to the editor's reducer. */
  dispatch: Dispatch<DraftAction>
  /** The translated error of a field, by its path; undefined when none. */
  errorOf: (path: string) => string | undefined
  /** Goes to the second step, the days' exercises. */
  onNext: () => void
}

/** The choices of "Number of days": 1, 2… up to the backend's limit. */
const DAY_COUNTS = Array.from({ length: LIMITS.days }, (_, index) => index + 1)

/** The durations offered as chips, in weeks: one, two and three months. Any other is typed. */
const DURATION_CHOICES = [4, 8, 12]

export function EditorOverview({ draft, dispatch, errorOf, onNext }: EditorOverviewProps) {
  const { t } = useTranslation()
  const countId = useId()
  const durationLabelId = useId()
  // "Other": a number of weeks typed, shown also for a plan saved with one
  // the chips do not offer
  const [otherDuration, setOtherDuration] = useState(() => draft.durationWeeks !== '' && !DURATION_CHOICES.includes(Number(draft.durationWeeks)))

  function chooseDuration(weeks: string) {
    setOtherDuration(false)
    dispatch({ type: 'setPlanField', field: 'durationWeeks', value: weeks })
  }
  // Waiting for confirmation: a day it would remove has exercises
  const [pendingCount, setPendingCount] = useState<number | null>(null)

  /**
   * Sets the number of days: new days at the end, named with the next
   * letters ("Day C", "Day D"), or the last days removed.
   */
  function applyCount(count: number) {
    for (let index = draft.days.length; index < count; index++) {
      dispatch({ type: 'addDay', name: t('plans.editor.defaultDayName', { letter: dayLetter(index) }) })
    }
    // From the last one down, so each index still names its day
    for (let index = draft.days.length - 1; index >= count; index--) {
      dispatch({ type: 'removeDay', day: index })
    }
  }

  /**
   * The select changed. Fewer days removes the last ones: when one of them
   * already has exercises, the dialog asks first.
   */
  function chooseCount(count: number) {
    const removed = draft.days.slice(count)
    if (removed.some(day => day.items.length > 0)) setPendingCount(count)
    else applyCount(count)
  }

  const pendingNames = pendingCount === null ? '' : draft.days.slice(pendingCount).map(day => day.name.trim() || '…').join(', ')

  return (
    // The form with sections of D1.5: a container, so its columns follow its
    // own width, beside the sidebar or not
    <div className="@container flex flex-col gap-6">
      <div className="flex flex-col divide-y">
        <FormSection title={t('plans.editor.planSection')} description={t('plans.editor.planSectionHint')}>
          <div className="grid gap-4 @xl:grid-cols-2">
            <FormField
              label={t('plans.editor.planName')}
              value={draft.name}
              onChange={event => dispatch({ type: 'setPlanField', field: 'name', value: event.target.value })}
              error={errorOf('name')}
              maxLength={100}
            />
            <FormField
              label={t('plans.editor.goal')}
              placeholder={t('plans.editor.goalPlaceholder')}
              value={draft.goal}
              onChange={event => dispatch({ type: 'setPlanField', field: 'goal', value: event.target.value })}
              error={errorOf('goal')}
              maxLength={100}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="plan-notes">{t('plans.editor.notes')}</Label>
            <Textarea
              id="plan-notes"
              value={draft.notes}
              onChange={event => dispatch({ type: 'setPlanField', field: 'notes', value: event.target.value })}
              maxLength={2000}
              className="min-h-20 rounded-xl md:text-base"
            />
          </div>
        </FormSection>

        {/* Both optional, never a limit: Home says when the plan is ending */}
        <FormSection title={t('plans.editor.durationLabel')} description={t('plans.editor.durationHint')}>
          {/* Chips, as Home's days: the common lengths in sight, and a field
              for the rest, rather than a list of 52 */}
          <div className="flex flex-col gap-2">
            <p id={durationLabelId} className="text-sm font-medium">{t('plans.editor.duration')}</p>
            <div role="group" aria-labelledby={durationLabelId} className="flex flex-wrap gap-2">
              <DurationChip pressed={!otherDuration && draft.durationWeeks === ''} onClick={() => chooseDuration('')}>
                {t('plans.editor.durationNone')}
              </DurationChip>
              {DURATION_CHOICES.map(weeks => (
                <DurationChip key={weeks} pressed={!otherDuration && draft.durationWeeks === String(weeks)} onClick={() => chooseDuration(String(weeks))}>
                  {t('plans.duration.months', { count: weeks / 4 })}
                </DurationChip>
              ))}
              <DurationChip pressed={otherDuration} onClick={() => setOtherDuration(true)}>
                {t('plans.editor.durationOther')}
              </DurationChip>
            </div>
            {!otherDuration && errorOf('durationWeeks') && <p role="alert" className="text-sm text-destructive">{errorOf('durationWeeks')}</p>}
          </div>
          <div className="grid gap-4 @md:grid-cols-[repeat(auto-fill,minmax(12rem,14rem))]">
            {otherDuration && (
              <FormField
                label={t('plans.editor.durationWeeks', { max: MAX_DURATION_WEEKS })}
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_DURATION_WEEKS}
                value={draft.durationWeeks}
                onChange={event => dispatch({ type: 'setPlanField', field: 'durationWeeks', value: event.target.value })}
                error={errorOf('durationWeeks')}
              />
            )}
            <FormField
              label={t('plans.editor.startsOn')}
              type="date"
              value={draft.startsOn}
              onChange={event => dispatch({ type: 'setPlanField', field: 'startsOn', value: event.target.value })}
              error={errorOf('startsOn')}
            />
          </div>
        </FormSection>

        <FormSection title={t('plans.editor.daysLabel')} description={t('plans.editor.daysHint')}>
          <div className="flex flex-col gap-2 @md:w-40">
            <Label htmlFor={countId}>{t('plans.editor.dayCount')}</Label>
            {/* Native: on a phone, the system's own wheel, easy with a thumb */}
            <NativeSelect
              id={countId}
              value={String(draft.days.length)}
              onChange={event => chooseCount(Number(event.target.value))}
              className="w-full [&_select]:h-12 [&_select]:rounded-xl [&_select]:text-base"
            >
              {DAY_COUNTS.map(count => (
                <NativeSelectOption key={count} value={String(count)}>{count}</NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          <div className="grid gap-4 @xl:grid-cols-2 @4xl:grid-cols-3">
            {draft.days.map((day, index) => (
              <FormField
                key={day.id}
                label={t('plans.editor.dayNameOf', { number: index + 1 })}
                value={day.name}
                onChange={event => dispatch({ type: 'renameDay', day: index, name: event.target.value })}
                error={errorOf(`days.${index}.name`)}
                maxLength={50}
              />
            ))}
          </div>
        </FormSection>
      </div>

      {/* The step's one lime button (Save is outlined here, PlanEditor) */}
      <Button size="xl" className="self-end" onClick={onNext}>
        {t('plans.editor.next')}
        <ArrowRight aria-hidden="true" />
      </Button>

      {/* Nothing is saved until Save, but losing a day's work to a mis-tap
          on the select deserves a question */}
      <AlertDialog open={pendingCount !== null} onOpenChange={open => !open && setPendingCount(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('plans.editor.removeDaysTitle', { names: pendingNames })}</AlertDialogTitle>
            <AlertDialogDescription>{t('plans.editor.removeDaysText')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('plans.editor.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (pendingCount !== null) applyCount(pendingCount)
                setPendingCount(null)
              }}
            >
              {t('plans.editor.removeDaysConfirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/**
 * A choice of duration, a toggle as Home's day chips. The chosen look repeats
 * its classes with dark:, or the outline button's dark-theme colours would win.
 */
function DurationChip({ pressed, onClick, children }: { pressed: boolean, onClick: () => void, children: ReactNode }) {
  return (
    <Button
      type="button"
      variant="outline"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn('min-h-12 rounded-full px-4', pressed && 'border-primary bg-primary/15 text-foreground dark:border-primary dark:bg-primary/15')}
    >
      {children}
    </Button>
  )
}
