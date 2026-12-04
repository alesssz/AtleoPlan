/*
 * An exercise's cover in a row: its first photo's thumbnail, or a dumbbell
 * on grey when it has none, at one of the sizes the lists use. Decorative:
 * the exercise's name is always beside it.
 */
import { Dumbbell } from 'lucide-react'
import type { ExercisePhoto } from '@/api/exercises'
import { cn } from '@/lib/utils'

const SIZES = {
  /** A superset's stacked covers. */
  xs: { box: 'size-8 rounded-lg', icon: 'size-4' },
  /** The plan editor and its picker. */
  sm: { box: 'size-10 rounded-lg', icon: 'size-4' },
  /** A plan's rows, workout mode's next exercise. */
  md: { box: 'size-12 rounded-xl', icon: 'size-5' },
  /** The library, history. */
  lg: { box: 'size-14 rounded-xl', icon: 'size-6' },
  /** As large as its container: workout mode's current exercise. */
  fill: { box: 'size-full rounded-2xl', icon: 'size-7' },
} as const

interface ExerciseThumbProps {
  photo: ExercisePhoto | undefined
  size: keyof typeof SIZES
  /** In long lists, so a page does not download every photo at once. */
  lazy?: boolean
  className?: string
}

export function ExerciseThumb({ photo, size, lazy = false, className }: ExerciseThumbProps) {
  const { box, icon } = SIZES[size]
  if (photo) {
    return <img src={photo.thumb_url} alt="" loading={lazy ? 'lazy' : undefined} className={cn(box, 'shrink-0 bg-muted object-cover', className)} />
  }
  return (
    <span aria-hidden="true" className={cn(box, 'grid shrink-0 place-items-center bg-muted', className)}>
      <Dumbbell className={cn(icon, 'text-muted-foreground')} />
    </span>
  )
}
