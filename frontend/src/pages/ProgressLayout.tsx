/*
 * Progress's frame: its title, then its tabs, each a route of its own
 * (D1.4.12), so a reload keeps the tab and Home's calendar can open History
 * on a day.
 * Switching replaces the address, as Profile's tabs do: Back leaves Progress.
 */
import { Outlet, useLocation, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { FillTabsList, FillTabsTrigger } from '@/components/FillTabs'
import { PageHeader } from '@/components/PageHeader'
import { Tabs, TabsContent } from '@/components/ui/tabs'

const TABS = [
  { value: 'overview', path: '/progress' },
  { value: 'exercises', path: '/progress/exercises' },
  { value: 'records', path: '/progress/records' },
  { value: 'history', path: '/progress/history' },
] as const

export function ProgressLayout() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const tab = TABS.find(entry => entry.path === pathname.replace(/\/$/, ''))?.value ?? 'overview'
  const labels = { overview: t('progress.tabs.overview'), exercises: t('progress.tabs.exercises'), records: t('progress.tabs.records'), history: t('progress.tabs.history') }

  function openTab(value: string) {
    const next = TABS.find(entry => entry.value === value)
    if (next) void navigate(next.path, { replace: true })
  }

  return (
    <>
      {/* No eyebrow: the navigation already names the section */}
      <PageHeader title={t('pages.progress.title')} description={t('pages.progress.description')} />
      <Tabs value={tab} onValueChange={openTab} className="gap-6">
        <FillTabsList aria-label={t('progress.tabs.label')}>
          {/* Four on a phone: each as wide as its name rather than all equal,
              or "Panoramica" is cut and the row scrolls */}
          {TABS.map(({ value }) => <FillTabsTrigger key={value} value={value} label={labels[value]} className="min-w-0 basis-auto px-2.5" />)}
        </FillTabsList>
        {/* One panel, the open tab's: the route draws it */}
        <TabsContent value={tab} className="text-base">
          <Outlet />
        </TabsContent>
      </Tabs>
    </>
  )
}
