/*
 * The app's one select (D1.5): a 48 px field like the others, opening a list
 * in the app's style where there is a mouse, as the ⋯ menu does. On a touch
 * screen it is the native select, so a phone opens its own picker: a better
 * list for a thumb, and for seventeen muscles. Closed, both look the same.
 */
import { CheckIcon, ChevronDownIcon } from 'lucide-react'
import { Select as SelectPrimitive } from 'radix-ui'
import { useSyncExternalStore, type ComponentType } from 'react'
import { cn } from '@/lib/utils'

export interface AppSelectOption {
  value: string
  label: string
  disabled?: boolean
  /** The option's own language, for a screen reader: "Deutsch". */
  lang?: string
  /** Beside the label in the app's list; the phone's picker has none. */
  icon?: ComponentType<{ className?: string }>
}

interface AppSelectProps {
  id?: string
  value: string
  onValueChange: (value: string) => void
  options: readonly AppSelectOption[]
  /** Shown while the value is '' and no option has it: "Choose a day". */
  placeholder?: string
  disabled?: boolean
  invalid?: boolean
  /** Its name, when no <label> points to its id. */
  label?: string
  /** On the field: its width, its weight. It fills its container otherwise. */
  className?: string
}

const COARSE = '(pointer: coarse)'

function subscribe(onChange: () => void) {
  if (typeof window.matchMedia !== 'function') return () => {}
  const query = window.matchMedia(COARSE)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

// jsdom has no matchMedia: tests see the mouse's list
function touchScreen() {
  return typeof window.matchMedia === 'function' && window.matchMedia(COARSE).matches
}

const FIELD = 'h-12 w-full min-w-0 rounded-xl border border-input bg-transparent pr-10 pl-3.5 text-left text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30 dark:hover:bg-input/50'

// Radix keeps '' for "nothing chosen": an option meaning "none" (all muscles,
// no equipment) goes by this name inside it
const NONE = '__none__'

export function AppSelect(props: AppSelectProps) {
  const { id, value, onValueChange, options, placeholder, disabled, invalid, label, className } = props
  const touch = useSyncExternalStore(subscribe, touchScreen, () => false)
  const aria = { 'aria-label': label, 'aria-invalid': invalid || undefined }
  const hasNone = options.some(option => option.value === '')
  const chevron = <ChevronDownIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground" />

  if (touch) {
    return (
      <div className={cn('relative w-full min-w-0', className)}>
        <select id={id} value={value} disabled={disabled} onChange={event => onValueChange(event.target.value)} className={cn(FIELD, 'appearance-none truncate')} {...aria}>
          {placeholder !== undefined && !hasNone && <option value="" disabled>{placeholder}</option>}
          {options.map(option => (
            <option key={option.value} value={option.value} disabled={option.disabled} lang={option.lang}>{option.label}</option>
          ))}
        </select>
        {chevron}
      </div>
    )
  }

  return (
    <SelectPrimitive.Root value={value === '' && hasNone ? NONE : value} onValueChange={next => onValueChange(next === NONE ? '' : next)} disabled={disabled}>
      <SelectPrimitive.Trigger id={id} className={cn(FIELD, 'relative flex items-center data-placeholder:text-muted-foreground', className)} {...aria}>
        <span className="truncate"><SelectPrimitive.Value placeholder={placeholder} /></span>
        {chevron}
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          align="start"
          sideOffset={6}
          className="z-50 flex max-h-[min(22rem,var(--radix-select-content-available-height))] min-w-(--radix-select-trigger-width) flex-col overflow-hidden rounded-2xl border bg-popover p-1.5 text-popover-foreground shadow-xl data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95"
        >
          <SelectPrimitive.Viewport>
            {options.map((option) => {
              const Icon = option.icon
              return (
                <SelectPrimitive.Item
                  key={option.value}
                  value={option.value === '' ? NONE : option.value}
                  disabled={option.disabled}
                  lang={option.lang}
                  className="relative flex min-h-11 cursor-pointer items-center gap-3 rounded-xl py-2 pr-9 pl-3 text-base outline-none select-none data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:bg-muted data-[state=checked]:font-semibold"
                >
                  {Icon && <Icon className="size-4 shrink-0 text-muted-foreground" />}
                  <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator className="absolute right-3">
                    <CheckIcon aria-hidden="true" className="size-4 text-primary" />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              )
            })}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  )
}
