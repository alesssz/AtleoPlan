/*
 * The plan editor, in two steps on one draft: the plan's details and days,
 * then the days' exercises, as two tabs to move between freely. The step is
 * in the address (`?day=2`), so the phone's Back goes from the exercises to
 * the details and a reload stays put. Save and Cancel are one bar at the
 * bottom, the same in both (D1.5). The draft is stored locally at every
 * change and saved as a whole plan.
 *
 * `?add=` (from an exercise's page) adds its exercise once, when the editor
 * opens, to the day of `?day=`, and leaves the address, so a reload does not
 * add it twice: the kept draft already has it.
 */
import { Save, Undo2 } from 'lucide-react'
import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { useCurrentUser, useWeightUnit } from '@/api/auth'
import type { Exercise } from '@/api/exercises'
import type { PlanInput, PlanSaved } from '@/api/plans'
import { FormActions } from '@/components/FormActions'
import { FormBanner } from '@/components/FormBanner'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ApiError, TOO_MANY_REQUESTS } from '@/lib/http'
import { clearDraft, loadDraft, storeDraft } from '../draft-storage'
import { dayName, draftField, draftReducer, toPlanInput, validateDraft, type DraftErrors, type PlanDraft } from '../plan-draft'
import { EditorDays } from './EditorDays'
import { EditorOverview } from './EditorOverview'

/**
 * The user's rest when an exercise sets none and the user is not loaded
 * yet: the backend's own default (users.default_rest_seconds).
 */
const FALLBACK_REST_SECONDS = 90

/**
 * An error in a day's exercises ("days.2.items.0.sets.1.reps"), capturing the
 * day's index. Such an error shows in the second step; any other in the first.
 */
const ITEM_ERROR = /^days\.(\d+)\.items\./

/**
 * The history entry's state: whether the second step was opened from the
 * first, so the entry before it is the first step's.
 */
interface EditorHistoryState {
  fromPlan: boolean
}

/** What the editor says about `?add=`: added, or why not. */
type AddNotice
  = | { kind: 'added' | 'full', exercise: string, day: string }
    | { kind: 'failed' }

/** The draft the editor opens with, and the day `?add=` went to. */
interface Start {
  draft: PlanDraft
  /** The day's index, from 0. */
  day: number
  notice: AddNotice | null
}

/**
 * The index of the day `?day=` names (1 for the first), or null when it
 * names none of the draft's days: a hand-typed ?day=9, or a day just
 * discarded.
 */
function dayFromAddress(value: string | null, draft: PlanDraft): number | null {
  const requested = Number(value)
  return value !== null && Number.isInteger(requested) && requested >= 1 && requested <= draft.days.length ? requested - 1 : null
}

interface PlanEditorProps {
  /** The plan as it is opened: saved, or new and empty. */
  initial: PlanDraft
  /** The key of the draft kept in the browser (draft-storage.ts); null keeps none. */
  storageKey: string | null
  /** `?add=`'s exercise: undefined for none, null when it could not be read. */
  adding?: Exercise | null
  /** Sends the plan: POST for a new one, PUT for a saved one. */
  save: (input: PlanInput) => Promise<PlanSaved>
  /** Called after a save, with what the server answered. */
  onSaved: (saved: PlanSaved) => void
  /** The save button's text: "Create plan" or "Save". */
  submitLabel: string
  /** Where Cancel goes. */
  cancelTo: string
}

export function PlanEditor({ initial, storageKey, adding, save, onSaved, submitLabel, cancelTo }: PlanEditorProps) {
  const { t, i18n } = useTranslation()
  const { data: user } = useCurrentUser()
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const unit = useWeightUnit()
  const defaultRestSeconds = user?.default_rest_seconds ?? FALLBACK_REST_SECONDS
  // Whether the sets show the RPE field: a preference of Profile, off by default
  const showRpe = user?.show_rpe ?? false

  // Read once, when the editor opens
  const [kept] = useState(() => loadDraft(storageKey))
  const [start] = useState((): Start => {
    const base = kept?.draft ?? initial
    // A day that is not there: the first
    const day = dayFromAddress(searchParams.get('day'), base) ?? 0
    if (adding === undefined) return { draft: base, day, notice: null }
    if (adding === null) return { draft: base, day, notice: { kind: 'failed' } }
    const draft = draftReducer(base, { type: 'addExercises', day, exercises: [adding] })
    const before = base.days[day]!
    return {
      draft,
      day,
      notice: {
        // The reducer adds nothing to a full day
        kind: draft.days[day]!.items.length > before.items.length ? 'added' : 'full',
        exercise: adding.name,
        day: dayName(before.name, day, t),
      },
    }
  })
  const [draft, dispatch] = useReducer(draftReducer, start.draft)
  const [notice, setNotice] = useState(start.notice)

  // Replaced, so Back from the editor returns to the exercise's page
  const addInAddress = searchParams.has('add')
  useEffect(() => {
    if (addInAddress) setSearchParams({ day: String(start.day + 1) }, { replace: true })
  }, [addInAddress, setSearchParams, start.day])

  // Errors are paths by position (days.0.items.1.rest), and moving or removing
  // an exercise shifts them. So the browser's are worked out again from the
  // draft once a save has been tried, and the server's hold only for the
  // draft that was sent
  const [checked, setChecked] = useState(false)
  const [serverErrors, setServerErrors] = useState<{ draft: PlanDraft, errors: DraftErrors } | null>(null)
  const errors = useMemo((): DraftErrors => ({
    ...(checked ? validateDraft(draft, unit) : {}),
    ...(serverErrors?.draft === draft ? serverErrors.errors : {}),
  }), [checked, draft, unit, serverErrors])
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)

  // The simplest deep comparison of two plain trees
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial)

  // Forgotten again when it is back to the plan as opened
  useEffect(() => {
    if (dirty) storeDraft(storageKey, draft)
    else clearDraft(storageKey)
  }, [draft, dirty, storageKey])

  // The open day's index, or null for the first step
  const openDay = dayFromAddress(searchParams.get('day'), draft)
  const fromPlan = (location.state as EditorHistoryState | null)?.fromPlan === true

  /**
   * The translated message of a field's error, or undefined when it has none.
   * @param path the field's path in the draft, such as 'days.0.name'
   */
  function errorOf(path: string): string | undefined {
    const key = errors[path]
    return key === undefined ? undefined : key.startsWith('plans.') ? t(key as 'plans.editor.errors.tooLong') : key
  }

  /**
   * Whether any error's path starts with this text.
   * @param prefix such as 'days.1.items.', every error of the second day's exercises
   */
  function hasErrors(prefix: string): boolean {
    return Object.keys(errors).some(path => path.startsWith(prefix))
  }

  /**
   * Opens a day's tab in the second step. From the first step it is a new
   * history entry, so Back returns to the details; from another tab it
   * replaces the entry, so Back still returns to the details, not to the
   * last tab seen.
   * @param index the day's index, from 0
   */
  function goToDay(index: number) {
    if (index === openDay) return
    if (openDay === null) setSearchParams({ day: String(index + 1) }, { state: { fromPlan: true } satisfies EditorHistoryState })
    else setSearchParams({ day: String(index + 1) }, { replace: true, state: location.state as EditorHistoryState | null })
  }

  // The day the exercises' tab opens on: the last one seen
  const lastDay = useRef(0)
  useEffect(() => {
    if (openDay !== null) lastDay.current = openDay
  }, [openDay])

  /**
   * Back to the first step. When the second was opened from it, this is the
   * history's Back, so the browser's own Back button does not then return to
   * the exercises; otherwise (a reload, a link to ?day=2) the entry is
   * replaced.
   */
  function backToPlan() {
    if (fromPlan) void navigate(-1)
    else setSearchParams({}, { replace: true })
  }

  /**
   * Opens the step where errors are: the first, when any is there (the name,
   * a day's name); otherwise the tab of the first day with one.
   * @param found the errors, by path
   */
  function showErrors(found: DraftErrors) {
    const paths = Object.keys(found)
    if (paths.some(path => !ITEM_ERROR.test(path))) {
      if (openDay !== null) backToPlan()
      return
    }
    const firstDay = paths.map(path => ITEM_ERROR.exec(path)?.[1]).find(index => index !== undefined)
    if (firstDay !== undefined) goToDay(Number(firstDay))
  }

  /** Checks the draft, then sends it; on success, forgets the kept draft. */
  async function submit() {
    setFailure(null)
    setChecked(true)
    const found = validateDraft(draft, unit)
    if (Object.keys(found).length > 0) {
      showErrors(found)
      return
    }
    setSaving(true)
    try {
      const saved = await save(toPlanInput(draft, unit))
      clearDraft(storageKey)
      // Saved from the second step opened from the first: back to the first
      // step's entry first, so the plan's page replaces it and Back from
      // there does not return to the editor
      if (openDay !== null && fromPlan) await navigate(-1)
      onSaved(saved)
    }
    catch (error) {
      setSaving(false)
      if (error instanceof ApiError && error.status === 422) {
        // The backend names fields as the API does
        const fromServer: DraftErrors = {}
        for (const [field, messages] of Object.entries(error.fieldErrors)) {
          fromServer[draftField(field)] = messages[0] ?? ''
        }
        setServerErrors({ draft, errors: fromServer })
        showErrors(fromServer)
      }
      // Kept, as any failure: the draft is still here to save in a minute
      else if (error instanceof ApiError && error.status === TOO_MANY_REQUESTS) {
        setFailure(t('auth.errors.tooMany'))
      }
      else {
        setFailure(t('plans.editor.saveError'))
      }
    }
  }

  /** Back to the plan as it was opened, and forgets the kept draft. */
  function discard() {
    dispatch({ type: 'replace', draft: initial })
    // The exercise added went with the rest
    setNotice(null)
    setChecked(false)
    setServerErrors(null)
    setFailure(null)
    clearDraft(storageKey)
  }

  return (
    <div className="flex flex-col gap-6">
      {/* A draft from an earlier visit was brought back */}
      {kept && dirty && <FormBanner variant="success">{t('plans.editor.restored')}</FormBanner>}
      {notice && (
        <FormBanner variant={notice.kind === 'added' ? 'success' : 'error'}>
          {notice.kind === 'failed' ? t('plans.editor.adding.failed') : t(`plans.editor.adding.${notice.kind}`, { exercise: notice.exercise, day: notice.day })}
        </FormBanner>
      )}
      {/* Gone with the last error fixed */}
      {Object.keys(errors).length > 0
        ? <FormBanner variant="error">{t('plans.editor.invalid')}</FormBanner>
        : failure && <FormBanner variant="error">{failure}</FormBanner>}

      {/* The two steps, in any order. A numbered line, not pills, so they are
          not mistaken for the days' tabs under them. Manual activation: a
          step changes the history, and a tab that also opened on focus would
          add two entries for one tap */}
      <Tabs activationMode="manual" value={openDay === null ? 'plan' : 'days'} onValueChange={value => (value === 'days' ? goToDay(lastDay.current) : backToPlan())}>
        <TabsList variant="line" aria-label={t('plans.editor.steps')} className="h-auto! w-full gap-0 border-b p-0">
          <StepTab value="plan" number={1} label={t('plans.editor.stepPlan')} invalid={Object.keys(errors).some(path => !ITEM_ERROR.test(path))} />
          <StepTab value="days" number={2} label={t('plans.editor.stepExercises')} invalid={Object.keys(errors).some(path => ITEM_ERROR.test(path))} />
        </TabsList>
        <TabsContent value="plan" className="pt-6">
          <EditorOverview draft={draft} dispatch={dispatch} errorOf={errorOf} />
        </TabsContent>
        <TabsContent value="days" className="pt-6">
          {openDay !== null && (
            <EditorDays
              draft={draft}
              openDay={openDay}
              dispatch={dispatch}
              errorOf={errorOf}
              hasErrors={hasErrors}
              unit={unit}
              showRpe={showRpe}
              defaultRestSeconds={defaultRestSeconds}
              language={i18n.language}
              onOpenDay={goToDay}
            />
          )}
        </TabsContent>
      </Tabs>

      <FormActions>
        {dirty && (
          <Button size="xl" variant="outline" disabled={saving} onClick={discard}>
            <Undo2 aria-hidden="true" />
            {t('plans.editor.discard')}
          </Button>
        )}
        <Button asChild size="xl" variant="outline">
          <Link to={cancelTo}>{t('plans.editor.cancel')}</Link>
        </Button>
        <Button size="xl" pending={saving} onClick={() => void submit()}>
          <Save aria-hidden="true" />
          {submitLabel}
        </Button>
      </FormActions>
    </div>
  )
}

interface StepTabProps {
  value: string
  number: number
  label: string
  /** A red dot: an error waits in this step. */
  invalid?: boolean
}

/** A step of the editor: its number in a circle, lime when open, and its name. */
function StepTab({ value, number, label, invalid = false }: StepTabProps) {
  const { t } = useTranslation()
  return (
    <TabsTrigger
      value={value}
      className="group/step min-h-12 flex-1 basis-0 gap-2 rounded-none text-base after:bg-primary! data-[state=active]:after:opacity-100"
    >
      <span aria-hidden="true" className="grid size-6 place-items-center rounded-full border text-xs group-data-[state=active]/step:border-primary group-data-[state=active]/step:bg-primary group-data-[state=active]/step:text-primary-foreground">
        {number}
      </span>
      {label}
      {invalid && (
        <span className="size-2 rounded-full bg-destructive">
          <span className="sr-only">{t('plans.editor.invalid')}</span>
        </span>
      )}
    </TabsTrigger>
  )
}
