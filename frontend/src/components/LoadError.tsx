/*
 * A screen, or a part of one, that could not be read: what failed and Retry.
 * With `notFound`, a 403 or 404 says the thing is not here and leads back
 * instead, since retrying would change nothing (NotHere).
 */
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { isNotHere } from '@/lib/http'
import { cn } from '@/lib/utils'

/** What LoadError needs of a query: TanStack's results, one or several, fit. */
export interface RetryableQuery {
  error: unknown
  isFetching: boolean
  refetch: () => Promise<unknown>
}

export interface BackTo {
  to: string
  label: string
}

interface LoadErrorProps {
  message: string
  query: RetryableQuery
  /** What to say on a 403 or 404, and where to go back to. */
  notFound?: { message: string } & BackTo
  className?: string
}

export function LoadError({ message, query, notFound, className }: LoadErrorProps) {
  const { t } = useTranslation()
  if (notFound && isNotHere(query.error)) return <NotHere message={notFound.message} back={notFound} className={className} />

  return (
    <div role="alert" className={cn('flex flex-col items-start gap-4', className)}>
      <p>{message}</p>
      <Button variant="outline" size="xl" onClick={() => void query.refetch()} pending={query.isFetching}>{t('server.retry')}</Button>
    </div>
  )
}

interface NotHereProps {
  message: string
  back: BackTo
  className?: string
}

/** Nothing to show and nothing to retry: the way back. */
export function NotHere({ message, back, className }: NotHereProps) {
  return (
    <div role="alert" className={cn('flex flex-col items-start gap-4', className)}>
      <p>{message}</p>
      <Link to={back.to} className="font-semibold text-primary">{back.label}</Link>
    </div>
  )
}
