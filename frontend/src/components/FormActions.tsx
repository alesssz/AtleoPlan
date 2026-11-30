/*
 * The actions of a form (D1.5): one bar at the bottom, on the right, the same
 * in every editor, Cancel outlined and Save, the screen's one lime button,
 * last. It stays in sight while a long form scrolls, above the phone's tab
 * bar; inside a window, at the window's bottom.
 */
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface FormActionsProps {
  /** The buttons, all `size="xl"` so they are one height, Save last. */
  children: ReactNode
  /** In a dialog: no tab bar to keep clear of. */
  inDialog?: boolean
}

export function FormActions({ children, inDialog = false }: FormActionsProps) {
  return (
    <div
      className={cn(
        'sticky z-20 -mx-1 flex flex-wrap items-center justify-end gap-3 border-t bg-background/85 px-1 py-3 backdrop-blur',
        inDialog ? 'bottom-0' : 'bottom-[calc(4rem+env(safe-area-inset-bottom))] sm:bottom-0',
      )}
    >
      {children}
    </div>
  )
}
