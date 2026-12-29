/*
 * The screens that make or reset a password, where the server offers them
 * (useAuthOptions). Elsewhere a link to one, from an old email or a bookmark,
 * lands on /login, which offers Google.
 */
import { Navigate, Outlet } from 'react-router'
import { passwordsOffered, useAuthOptions } from '@/api/auth'

export function RequirePasswords() {
  const options = useAuthOptions()

  // Offline the request is paused rather than failed: not waited for
  if (options.isPending && options.fetchStatus !== 'paused') return null

  return passwordsOffered(options) ? <Outlet /> : <Navigate to="/login" replace />
}
