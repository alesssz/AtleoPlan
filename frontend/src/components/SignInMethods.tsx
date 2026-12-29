/*
 * Profile's Sign-in group: whether Google is linked and whether there is a
 * password. Linking and unlinking Google wait for a second provider; until
 * then Continue with Google on the sign-in page links it. An account made
 * with Google has no password, and gets the reset email to choose one, where
 * the server offers passwords: elsewhere the row is left out.
 */
import { KeyRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuthOptions, useSendPasswordLink, type User } from '@/api/auth'
import { GoogleMark } from '@/components/GoogleSignIn'
import { SettingGroup } from '@/components/SettingGroup'
import { SettingRow } from '@/components/SettingRow'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ApiError, TOO_MANY_REQUESTS } from '@/lib/http'

export function SignInMethods({ user }: { user: User }) {
  const { t } = useTranslation()
  const sendLink = useSendPasswordLink()
  const options = useAuthOptions()
  // Not before the server has said: the button would show, then go
  const passwordRow = user.has_password || options.data?.passwords === true

  const status = sendLink.error instanceof ApiError ? sendLink.error.status : undefined
  const sendError = status === 0
    ? t('auth.errors.network')
    : status === TOO_MANY_REQUESTS ? t('profile.signIn.tooMany') : t('auth.errors.unexpected')

  let passwordText = t('profile.signIn.passwordSet')
  if (!user.has_password) {
    passwordText = sendLink.isSuccess ? t('profile.signIn.sent', { email: user.email }) : t('profile.signIn.passwordNone')
  }

  return (
    <SettingGroup title={t('profile.signIn.title')}>
      <SettingRow
        icon={GoogleMark}
        label={t('profile.signIn.google')}
        description={user.google ? t('profile.signIn.googleLinked') : t('profile.signIn.googleNotLinked')}
        inline={user.google}
      >
        <Badge variant={user.google ? 'default' : 'outline'}>{user.google ? t('profile.signIn.linked') : t('profile.signIn.notLinked')}</Badge>
      </SettingRow>

      {/* A badge beside a short text, as a switch; under a long one, and the
          button always, or the text is squeezed into a narrow column */}
      {passwordRow && (
        <SettingRow
          icon={KeyRound}
          label={t('profile.signIn.password')}
          inline={user.has_password}
          description={(
            <>
              {/* Polite: said when the link has gone, or why it has not */}
              <span aria-live="polite">{passwordText}</span>
              {sendLink.isError && <span role="alert" className="mt-1 block text-destructive">{sendError}</span>}
            </>
          )}
        >
          {user.has_password
            ? <Badge>{t('profile.signIn.set')}</Badge>
            : (
                <Button variant="outline" onClick={() => sendLink.mutate()} pending={sendLink.isPending}>
                  {sendLink.isSuccess ? t('profile.signIn.sendAgain') : t('profile.signIn.sendLink')}
                </Button>
              )}
        </SettingRow>
      )}
    </SettingGroup>
  )
}
