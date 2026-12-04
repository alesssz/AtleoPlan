/*
 * While a screen, or a part of it, is read: grey shapes where it will be, and
 * for a screen reader what is being read.
 */
import type { ReactNode } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

interface LoadingProps {
  /** What is being read, said by a screen reader. */
  label: string
  className?: string
  /** The skeletons. */
  children: ReactNode
}

export function Loading({ label, className, children }: LoadingProps) {
  return (
    <div role="status" className={cn('flex flex-col gap-4', className)}>
      {children}
      <span className="sr-only">{label}</span>
    </div>
  )
}

interface SkeletonRowsProps {
  label: string
  /** Enough to fill a phone's screen without a jump when the rows come. */
  count?: number
  /** Each row's height and corners. */
  rowClassName: string
  className?: string
}

/** A list's rows, all alike, while the list is read. */
export function SkeletonRows({ label, count = 3, rowClassName, className }: SkeletonRowsProps) {
  return (
    <Loading label={label} className={cn('gap-3', className)}>
      {Array.from({ length: count }, (_, index) => <Skeleton key={index} className={cn('w-full', rowClassName)} />)}
    </Loading>
  )
}
