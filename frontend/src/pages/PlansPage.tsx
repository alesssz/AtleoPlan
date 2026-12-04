// The archived view is in the address (`?archived=1`), so Back from a plan returns to it
import { Archive, ClipboardList, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import { usePlans } from '@/api/plans'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { SegmentedButtons } from '@/components/SegmentedButtons'
import { ImportPlanButton } from '@/components/plans/ImportPlanButton'
import { PlanCard } from '@/components/plans/PlanCard'
import { Button } from '@/components/ui/button'
import { LoadError } from '@/components/LoadError'
import { SkeletonRows } from '@/components/Loading'
import { shownData } from '@/lib/shown-data'

const SKELETON_CARDS = 3

const VIEWS = ['current', 'archived'] as const

export function PlansPage() {
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const archived = searchParams.get('archived') === '1'
  const plans = usePlans(archived)
  const list = shownData(plans)

  /**
   * Replaces the history entry: Back leaves the page instead of undoing the switch.
   */
  function showView(view: (typeof VIEWS)[number]) {
    setSearchParams(view === 'archived' ? { archived: '1' } : {}, { replace: true })
  }

  return (
    <>
      <PageHeader
        title={t('pages.plans.title')}
        description={t('pages.plans.description')}
        actions={(
          <>
            <Button asChild size="xl">
              <Link to="/plans/new">
                <Plus aria-hidden="true" />
                {t('plans.new')}
              </Link>
            </Button>
            <ImportPlanButton />
          </>
        )}
      />

      <SegmentedButtons
        label={t('plans.viewLabel')}
        options={VIEWS}
        labelOf={view => t(`plans.view.${view}`)}
        value={archived ? 'archived' : 'current'}
        onChange={showView}
        className="mb-6"
      />

      <section aria-label={t(`plans.view.${archived ? 'archived' : 'current'}`)}>
        {plans.isPending && (
          <SkeletonRows label={t('plans.loading')} count={SKELETON_CARDS} rowClassName="h-28 rounded-3xl" className="grid grid-cols-1 sm:grid-cols-2" />
        )}

        {!plans.isPending && list === undefined && (
          <LoadError message={t('plans.loadError')} query={plans} />
        )}

        {list?.length === 0 && (
          archived
            ? <EmptyState icon={Archive} title={t('plans.noArchivedTitle')} description={t('plans.noArchivedText')} />
            : (
                <EmptyState
                  icon={ClipboardList}
                  title={t('plans.emptyTitle')}
                  description={t('plans.emptyText')}
                  actions={(
                    <Button asChild size="xl">
                      <Link to="/plans/new">
                        <Plus aria-hidden="true" />
                        {t('plans.new')}
                      </Link>
                    </Button>
                  )}
                />
              )
        )}

        {list !== undefined && list.length > 0 && (
          // The API puts the active one first
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {list.map(plan => (
              <li key={plan.id}>
                <PlanCard plan={plan} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
