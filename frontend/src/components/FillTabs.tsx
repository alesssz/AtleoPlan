/*
 * Tabs that share their row (D1.5): each as wide as the others, the row filled
 * up to the actions beside it. Below 6rem a tab stops shrinking and the row
 * scrolls sideways; a long name ends with "…" and is whole in its tooltip.
 */
import type { ComponentProps } from 'react'
import { TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

export function FillTabsList({ className, ...props }: ComponentProps<typeof TabsList>) {
  // overflow-x alone makes overflow-y `auto` too: on a screen scaled to 150% a tab's
  // hidden underline sticks out by a fraction of a pixel, enough for a scrollbar
  return <TabsList className={cn('h-auto! w-full min-w-0 justify-start overflow-x-auto overflow-y-hidden rounded-xl p-1', className)} {...props} />
}

interface FillTabsTriggerProps extends Omit<ComponentProps<typeof TabsTrigger>, 'title'> {
  /** The tab's name, also its tooltip when cut short. */
  label: string
}

export function FillTabsTrigger({ label, className, children, ...props }: FillTabsTriggerProps) {
  return (
    <TabsTrigger title={label} className={cn('min-h-12 min-w-24 flex-1 basis-0 rounded-lg px-3 text-sm', className)} {...props}>
      <span className="truncate">{label}</span>
      {children}
    </TabsTrigger>
  )
}
