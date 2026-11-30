/*
 * One plan, its days as tabs. The open day is in the address (`?day=2`), so a
 * reload or Back from an exercise returns to it.
 */
import { Archive, ArchiveRestore, ArrowLeft, Download, Ellipsis, Pencil, Play, Star, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { useCurrentUser } from '@/api/auth'
import { useDeletePlan, usePlan, usePlanAction, useStartPlanAgain, type Plan, type PlanDay } from '@/api/plans'
import { FormBanner } from '@/components/FormBanner'
import { PageHeader } from '@/components/PageHeader'
import { DayTabs } from '@/components/plans/DayTabs'
import { PlanDayView } from '@/components/plans/PlanDayView'
import { PlanScheduleLine } from '@/components/plans/PlanScheduleLine'
import { ResumeBanner } from '@/components/workout/ResumeBanner'
import { loadActiveSession } from '@/components/workout/session-storage'
import { usePrepareWorkouts } from '@/components/workout/usePrepareWorkouts'
import { FALLBACK_REST_SECONDS, useStartWorkout } from '@/components/workout/useStartWorkout'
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
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { dayKey } from '@/lib/calendar'
import { formatDayMonth } from '@/lib/format'
import { ApiError } from '@/lib/http'
import { planSchedule } from '@/lib/plan-schedule'
import { shownData } from '@/lib/shown-data'
import { cn } from '@/lib/utils'
import { useExportPlan } from '@/components/plans/useExportPlan'
import type { PlanImportedState } from '@/components/plans/ImportPlanButton'
import type { PlanSavedState } from '@/pages/PlanEditorPage'

export function PlanDetailPage() {
  const { t, i18n } = useTranslation()
  // The route always has it; useParams() types it as optional
  const id = useParams().id ?? ''
  const plan = usePlan(id, i18n.language)
  const shown = shownData(plan)
  usePrepareWorkouts(id)

  if (plan.isPending) {
    return (
      <div role="status" className="flex flex-col gap-4">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-64 w-full rounded-3xl" />
        <span className="sr-only">{t('plans.detail.loading')}</span>
      </div>
    )
  }

  if (shown === undefined) {
    // 404 and 403 alike: for the user both mean "not here"
    const missing = plan.error instanceof ApiError && [403, 404].includes(plan.error.status)
    return (
      <div role="alert" className="flex flex-col items-start gap-4">
        <p>{missing ? t('plans.detail.notFound') : t('plans.detail.loadError')}</p>
        {missing
          ? <Link to="/plans" className="font-semibold text-primary">{t('plans.detail.back')}</Link>
          : <Button variant="outline" onClick={() => void plan.refetch()}>{t('server.retry')}</Button>}
      </div>
    )
  }

  return <PlanDetail plan={shown} />
}

interface PlanDetailProps {
  /** The plan, loaded. */
  plan: Plan
}

function PlanDetail({ plan }: PlanDetailProps) {
  const { t, i18n } = useTranslation()
  // Already cached: RequireAuth asked before any page opened
  const { data: user } = useCurrentUser()
  const action = usePlanAction(plan.id)
  const startAgain = useStartPlanAgain(plan.id)
  const exporting = useExportPlan(plan)
  // A plan past its end asks first whether to start again from today
  const [askingRestart, setAskingRestart] = useState(false)
  const schedule = planSchedule(plan, new Date())

  function makeActive() {
    if (schedule?.state === 'ended') setAskingRestart(true)
    else action.mutate('activate')
  }
  const [searchParams, setSearchParams] = useSearchParams()
  const archived = plan.archived_at !== null
  // From the editor after a save, or from an import with the exercises it
  // created
  const state = useLocation().state as (Partial<PlanSavedState> & Partial<PlanImportedState>) | null
  // Dropped when the banner deletes it, so Start works again
  const [active, setActive] = useState(loadActiveSession)

  // A hand-typed ?day=9 opens the first
  const requested = Number(searchParams.get('day') ?? '1')
  const dayIndex = Number.isInteger(requested) && requested >= 1 && requested <= plan.days.length ? requested - 1 : 0

  /**
   * Replaces the history entry: Back leaves the plan, not the last day seen.
   * @param index the day's index, 0 for the first
   */
  function openDay(index: number) {
    setSearchParams({ day: String(index + 1) }, { replace: true })
  }

  return (
    <>
      <Link to={archived ? '/plans?archived=1' : '/plans'} className="mb-4 inline-flex min-h-12 items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft aria-hidden="true" className="size-4" />
        {t('plans.detail.back')}
      </Link>

      {/* The plan itself, the page's one glowing card: name, goal, state,
          notes, and what can be done with it */}
      <section aria-label={plan.name} className="border-glow mb-6 flex flex-col gap-4 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
          <div className="flex min-w-0 flex-1 basis-72 flex-col gap-3">
            {/* No eyebrow: the navigation already names the section */}
            <PageHeader title={plan.name} description={plan.goal ?? undefined} className="mb-0" />
            {(plan.is_active || archived || plan.duration_weeks !== null) && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                {plan.is_active && <Badge>{t('plans.active')}</Badge>}
                {archived && <Badge variant="secondary">{t('plans.archivedBadge')}</Badge>}
                <PlanScheduleLine plan={plan} />
              </div>
            )}
            {archived && <p className="text-sm text-muted-foreground">{t('plans.detail.archivedText')}</p>}
          </div>

          {/* The common actions in sight, the rare ones behind ⋯ (D1.5). An
              archived plan cannot be made active (PlanPolicy::activate) */}
          <div className="flex flex-wrap items-center gap-3">
            {!plan.is_active && !archived && (
              <Button size="xl" variant="outline" disabled={action.isPending || startAgain.isPending} pending={(action.isPending && action.variables === 'activate') || startAgain.isPending} onClick={makeActive}>
                <Star aria-hidden="true" />
                {t('plans.detail.setActive')}
              </Button>
            )}
            <Button asChild size="xl" variant="outline">
              <Link to={`/plans/${plan.id}/edit`}>
                <Pencil aria-hidden="true" />
                {t('plans.detail.edit')}
              </Link>
            </Button>
            <PlanMenu
              plan={plan}
              busy={(action.isPending && action.variables !== 'activate') || exporting.busy}
              onArchive={() => action.mutate(archived ? 'unarchive' : 'archive')}
              onExport={() => void exporting.exportPlan()}
            />
          </div>
        </div>

        {plan.notes && (
          <section aria-labelledby="plan-notes-title" className="rounded-2xl border bg-background/40 p-4">
            <h2 id="plan-notes-title" className="mb-1 text-sm text-muted-foreground">{t('plans.detail.notes')}</h2>
            <p className="whitespace-pre-line">{plan.notes}</p>
          </section>
        )}
      </section>

      {/* Three ways: from today, its old dates, or not now */}
      {schedule && (
        <AlertDialog open={askingRestart} onOpenChange={setAskingRestart}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t('plans.detail.restartTitle', { name: plan.name })}</AlertDialogTitle>
              <AlertDialogDescription>{t('plans.detail.restartText', { weeks: schedule.weeks, date: formatDayMonth(schedule.lastDay, i18n.language) })}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t('plans.detail.restartCancel')}</AlertDialogCancel>
              <AlertDialogAction variant="outline" onClick={() => action.mutate('activate')}>{t('plans.detail.restartKeep')}</AlertDialogAction>
              <AlertDialogAction onClick={() => startAgain.mutate(dayKey(new Date()))}>{t('plans.detail.restartToday')}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      <div className="flex flex-col gap-6">
        {/* Saved over a version changed elsewhere: the last change won */}
        {state?.changedElsewhere && <FormBanner variant="error">{t('plans.detail.changedElsewhere')}</FormBanner>}

        {/* With the exercises the import created */}
        {state?.createdExercises && (
          <FormBanner variant="success">
            {state.createdExercises.length > 0
              ? `${t('plans.import.done')} ${t('plans.import.created', { count: state.createdExercises.length, names: state.createdExercises.join(', ') })}`
              : t('plans.import.done')}
          </FormBanner>
        )}

        {active && <ResumeBanner session={active} onDiscarded={() => setActive(null)} />}

        {(action.isError || startAgain.isError) && <FormBanner variant="error">{t('plans.detail.actionError')}</FormBanner>}
        {exporting.failed && <FormBanner variant="error">{t('plans.detail.exportError')}</FormBanner>}

        {/* Controlled by the address */}
        {plan.days.length === 0
          ? <p className="text-muted-foreground">{t('plans.detail.noDays')}</p>
          : (
              // The days fill the row up to Start (D1.5); on a phone Start
              // goes under them, the whole width
              <DayTabs
                days={plan.days}
                open={dayIndex}
                onOpen={openDay}
                label={t('plans.detail.daysLabel')}
                rowClassName="flex flex-col gap-3 sm:flex-row sm:items-center"
                pickerClassName="sm:flex-1"
                actions={plan.days[dayIndex] && <StartDayButton plan={plan} day={plan.days[dayIndex]} busy={active !== null} />}
                note={active !== null && <p className="text-sm text-muted-foreground">{t('workout.busy')}</p>}
                panelClassName="pt-2 text-base"
                renderDay={day => (
                  <PlanDayView
                    day={day}
                    weightUnit={user?.weight_unit ?? 'kg'}
                    defaultRestSeconds={user?.default_rest_seconds ?? FALLBACK_REST_SECONDS}
                  />
                )}
              />
            )}
      </div>
    </>
  )
}

interface StartDayButtonProps {
  plan: Plan
  day: PlanDay
  /** True when a workout is already in progress on this phone; the reason is written under the days. */
  busy: boolean
}

/**
 * The same steps as Home's Start (useStartWorkout), on the open day: the
 * page's one lime button.
 */
function StartDayButton({ plan, day, busy }: StartDayButtonProps) {
  const { t } = useTranslation()
  const { starting, startDay } = useStartWorkout()

  return (
    <Button size="xl" className="sm:max-w-xs sm:shrink-0" disabled={busy || day.items.length === 0} pending={starting} onClick={() => void startDay(plan, day)}>
      {/* Every day's label in one cell, the others unseen: the button is as
          wide as the longest, so the days beside it keep their width when
          another is opened. The icon goes with each, to be centred with it */}
      <span className="grid min-w-0 grid-cols-1 justify-items-center">
        {plan.days.map(entry => (
          <span key={entry.id} aria-hidden={entry.id !== day.id || undefined} className={cn('inline-flex max-w-full items-center gap-2 [grid-area:1/1]', entry.id !== day.id && 'invisible')}>
            <Play aria-hidden="true" className="shrink-0" />
            <span className="truncate">{t('home.startDay', { day: entry.name })}</span>
          </span>
        ))}
      </span>
    </Button>
  )
}

interface PlanMenuProps {
  plan: Plan
  /** Archiving or exporting: the button shows it is busy. */
  busy: boolean
  onArchive: () => void
  onExport: () => void
}

/**
 * The plan's rare actions behind ⋯: archive (or restore), export, delete.
 * Delete asks first, as a plan deleted cannot be brought back, then opens
 * the plan list. The dialog is outside the menu, which closes as it opens.
 */
function PlanMenu({ plan, busy, onArchive, onExport }: PlanMenuProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const remove = useDeletePlan(plan.id)
  const [confirming, setConfirming] = useState(false)
  const archived = plan.archived_at !== null

  return (
    <>
      {/* Not modal: the dialog it may open must get the focus */}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button size="icon-xl" variant="outline" aria-label={t('plans.detail.more')} pending={busy}>
            <Ellipsis aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={onArchive}>
            {archived ? <ArchiveRestore aria-hidden="true" /> : <Archive aria-hidden="true" />}
            {archived ? t('plans.detail.unarchive') : t('plans.detail.archive')}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={onExport}>
            <Download aria-hidden="true" />
            {t('plans.detail.export')}
          </DropdownMenuItem>
          <DropdownMenuItem destructive onSelect={() => setConfirming(true)}>
            <Trash2 aria-hidden="true" />
            {t('plans.detail.delete')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('plans.detail.deleteTitle', { name: plan.name })}</AlertDialogTitle>
            <AlertDialogDescription>{t('plans.detail.deleteText')}</AlertDialogDescription>
          </AlertDialogHeader>
          {remove.isError && <FormBanner variant="error">{t('plans.detail.deleteError')}</FormBanner>}
          <AlertDialogFooter>
            <AlertDialogCancel>{t('plans.detail.cancel')}</AlertDialogCancel>
            {/* Open until the request is done; Back must not return to the
                deleted plan */}
            <AlertDialogAction
              variant="destructive"
              pending={remove.isPending}
              onClick={(event) => {
                event.preventDefault()
                remove.mutate(undefined, { onSuccess: () => void navigate('/plans', { replace: true }) })
              }}
            >
              {t('plans.detail.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
