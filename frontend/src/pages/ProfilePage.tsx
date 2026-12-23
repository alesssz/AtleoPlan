/*
 * Profile: the account, always in view, then the settings in four tabs:
 * Workout (the most used, open by default), App (language, theme, installing), Account
 * (how the user signs in), About (the server, and the admin panel for admins). The open tab is in the
 * address (?tab=app), so a reload or Back keeps it.
 */
import { ExternalLink, Languages, Palette, Server, ShieldCheck, UserRound } from 'lucide-react'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { useSignedInUser } from '@/api/auth'
import { FillTabsList, FillTabsTrigger } from '@/components/FillTabs'
import { LanguageSelect } from '@/components/LanguageSelect'
import { PageHeader } from '@/components/PageHeader'
import { ServerStatus } from '@/components/ServerStatus'
import { SettingGroup } from '@/components/SettingGroup'
import { SettingRow } from '@/components/SettingRow'
import { SignInMethods } from '@/components/SignInMethods'
import { SignOutButton } from '@/components/SignOutButton'
import { ThemeSelect } from '@/components/ThemeSelect'
import { WorkoutPreferences } from '@/components/WorkoutPreferences'
import { InstallRow } from '@/components/install/InstallRow'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent } from '@/components/ui/tabs'
import { formatWeight } from '@/lib/format'

/** The weight shown as an example of the language's number format. */
const EXAMPLE_WEIGHT = 82.5

const TABS = ['workout', 'app', 'account', 'about'] as const
type ProfileTab = typeof TABS[number]

/** The tab in the address; Workout when there is none, or an unknown one. */
function tabFrom(value: string | null): ProfileTab {
  return TABS.find(tab => tab === value) ?? 'workout'
}

export function ProfilePage() {
  const { t, i18n } = useTranslation()
  const languageId = useId()
  const themeId = useId()
  const user = useSignedInUser()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = tabFrom(searchParams.get('tab'))
  const labels: Record<ProfileTab, string> = {
    workout: t('preferences.workoutTitle'),
    app: t('preferences.appTitle'),
    account: t('profile.account'),
    about: t('profile.about'),
  }

  /** Replaces the address rather than adding to history: Back leaves Profile. */
  function openTab(value: string) {
    const next = tabFrom(value)
    setSearchParams(next === 'workout' ? {} : { tab: next }, { replace: true })
  }

  return (
    <>
      {/* No eyebrow: the navigation already names the section */}
      <PageHeader title={t('pages.profile.title')} description={t('pages.profile.description')} />

      <div className="flex flex-col gap-6">
        <section className="border-glow relative flex flex-col gap-5 overflow-hidden rounded-3xl p-6 sm:flex-row sm:items-center sm:p-8">
          <div aria-hidden="true" className="absolute -top-16 -right-16 size-48 rounded-full bg-primary/15 blur-3xl" />
          {/* The outer circle's gradient shows as a ring around the inner one */}
          <div aria-hidden="true" className="relative grid size-16 shrink-0 place-items-center rounded-full bg-linear-to-br from-primary to-timer p-0.5 sm:size-20">
            <div className="grid size-full place-items-center rounded-full bg-card">
              <UserRound className="size-8 text-primary sm:size-9" strokeWidth={1.75} />
            </div>
          </div>
          <div className="relative min-w-0 flex-1">
            <p className="truncate font-heading text-xl font-extrabold tracking-tight sm:text-2xl">{user.name}</p>
            <p className="mt-1 truncate text-sm text-muted-foreground">{user.email}</p>
          </div>
          <SignOutButton className="relative" />
        </section>

        {/* Controlled by the address. Each panel is named by its tab; in
            it, the rows sit in short titled groups, the same in every tab */}
        <Tabs value={tab} onValueChange={openTab} className="gap-4">
          <FillTabsList aria-label={t('preferences.title')}>
            {/* Each as wide as its name rather than all equal, as on Progress:
                four equal tabs need more than a phone's width, and the row
                would scroll */}
            {TABS.map(value => <FillTabsTrigger key={value} value={value} label={labels[value]} className="min-w-0 basis-auto px-2.5" />)}
          </FillTabsList>

          <TabsContent value="workout" className="text-base">
            <WorkoutPreferences />
          </TabsContent>

          <TabsContent value="app" className="flex flex-col gap-6 text-base">
            <SettingGroup title={t('preferences.groups.display')}>
              {/* The description shows the language's number format, "82,5 kg" */}
              <SettingRow
                icon={Languages}
                label={t('preferences.language')}
                description={t('preferences.languageHint', { weight: formatWeight(EXAMPLE_WEIGHT, i18n.language) })}
                controlId={languageId}
              >
                <LanguageSelect id={languageId} />
              </SettingRow>
              <SettingRow icon={Palette} label={t('preferences.theme')} description={t('preferences.themeHint')} controlId={themeId}>
                <ThemeSelect id={themeId} />
              </SettingRow>
            </SettingGroup>
            <InstallRow />
          </TabsContent>

          <TabsContent value="account" className="text-base">
            <SignInMethods user={user} />
          </TabsContent>

          <TabsContent value="about" className="flex flex-col gap-6 text-base">
            <SettingGroup title={t('server.title')}>
              <SettingRow icon={Server} label={t('server.status')} description={t('server.hint')}>
                <ServerStatus />
              </SettingRow>
            </SettingGroup>
            {/* Admins only. The panel is Laravel's, not a route of the app:
                a plain <a>, in a new tab, so the app stays where it was */}
            {user.admin_url && (
              <SettingGroup title={t('profile.adminTitle')}>
                <SettingRow icon={ShieldCheck} label={t('profile.adminPanel')} description={t('profile.adminHint')}>
                  <Button asChild variant="outline">
                    <a href={user.admin_url} target="_blank" rel="noopener">
                      {t('profile.adminOpen')}
                      <ExternalLink aria-hidden="true" />
                    </a>
                  </Button>
                </SettingRow>
              </SettingGroup>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </>
  )
}
