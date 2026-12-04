/*
 * One choice among a few, all in view: the library's source, the plans'
 * current or archived. The chosen one is filled and aria-pressed, never told
 * by colour alone.
 */
import { cn } from '@/lib/utils'

interface SegmentedButtonsProps<T extends string> {
  /** What is chosen, for a screen reader. */
  label: string
  options: readonly T[]
  labelOf: (option: T) => string
  value: T
  onChange: (option: T) => void
  /** The buttons share the width: a filter beside a search box. */
  fill?: boolean
  className?: string
}

export function SegmentedButtons<T extends string>({ label, options, labelOf, value, onChange, fill = false, className }: SegmentedButtonsProps<T>) {
  return (
    <div role="group" aria-label={label} className={cn(fill ? 'flex' : 'inline-flex', 'overflow-hidden rounded-xl border bg-card/60', className)}>
      {options.map(option => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
          className={cn(
            // 46 px plus the borders: 48 px, the search box's height
            'min-h-[46px] px-4 text-sm font-semibold transition-colors',
            fill && 'flex-1',
            option === value ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {labelOf(option)}
        </button>
      ))}
    </div>
  )
}
