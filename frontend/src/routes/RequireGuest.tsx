/*
 * The sign-in screens are for visitors only. A signed-in user goes where
 * RequireAuth sent them from: this is how signing in moves on, since the forms
 * only update who is signed in. The ways of signing in are asked beside the
 * user, so a screen never shows a form that then goes away.
 */
import { useTranslation } from 'react-i18next'
import { Navigate, Outlet, useLocation } from 'react-router'
import { isAwaitingUser, useAuthOptions, useCurrentUser } from '@/api/auth'
import { Skeleton } from '@/components/ui/skeleton'

/** RequireAuth's `from`, or Home. */
function destinationFrom(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from
  return typeof from === 'string' ? from : '/'
}

export function RequireGuest() {
  const { t } = useTranslation()
  const currentUser = useCurrentUser()
  const options = useAuthOptions()
  const location = useLocation()
  // Offline the request is paused rather than failed: not waited for
  const awaitingOptions = options.isPending && options.fetchStatus !== 'paused'

  // The form's size, so a signed-in user does not see it flash on the way in
  if (isAwaitingUser(currentUser) || awaitingOptions) {
    return (
      <div role="status" className="grid min-h-dvh place-items-center p-5">
        <Skeleton className="h-96 w-full max-w-md rounded-3xl" />
        <span className="sr-only">{t('auth.checking')}</span>
      </div>
    )
  }

  if (currentUser.data) {
    return <Navigate to={destinationFrom(location.state)} replace />
  }

  // Also when the server does not answer: submitting then says what is wrong
  return <Outlet />
}
