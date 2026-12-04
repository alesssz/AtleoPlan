/*
 * A card of a page, Progress's mostly: a heading that names it for a screen
 * reader (a region), an optional hint under it, and its content.
 */
import { useId, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface CardSectionProps {
  title: string
  /** A line under the heading: what to read in the card. */
  hint?: string
  /** Beside the heading, not in it, so it does not join the region's name. */
  titleExtra?: ReactNode
  className?: string
  children: ReactNode
}

export function CardSection({ title, hint, titleExtra, className, children }: CardSectionProps) {
  const titleId = useId()
  const heading = <h2 id={titleId} className="font-heading text-lg font-extrabold tracking-tight">{title}</h2>
  const titled = titleExtra
    ? (
        <div className="flex items-center gap-2">
          {heading}
          {titleExtra}
        </div>
      )
    : heading

  return (
    <section aria-labelledby={titleId} className={cn('flex flex-col gap-4 rounded-3xl border bg-card/60 p-5 sm:p-6', className)}>
      {hint === undefined
        ? titled
        : (
            <div>
              {titled}
              <p className="text-sm text-muted-foreground">{hint}</p>
            </div>
          )}
      {children}
    </section>
  )
}
