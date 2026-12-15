/*
 * A labelled field with its error, wired for screen readers; every form uses
 * it.
 */
import { useId, type ComponentProps, type ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

export interface FormFieldProps extends ComponentProps<'input'> {
  label: string
  error?: string
  /** A 48 px button at the input's right end, inside it: PasswordField's eye. */
  action?: ReactNode
}

/**
 * 48 px tall for touch. The text is 16 px on purpose: below that, iPhones zoom
 * in when a field is focused.
 */
export function FormField({ label, error, action, 'aria-describedby': describedBy, ...inputProps }: FormFieldProps) {
  const id = useId()
  const errorId = `${id}-error`
  // The error first, then what the caller adds (NewPasswordField's rules)
  const description = [error ? errorId : undefined, describedBy].filter(Boolean).join(' ')

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          // Room for the action, so the text never runs under it
          className={cn('h-12 rounded-xl px-4 md:text-base', action !== undefined && 'pr-12')}
          aria-invalid={error ? true : undefined}
          aria-describedby={description || undefined}
          {...inputProps}
        />
        {action}
      </div>
      {error && <p id={errorId} role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  )
}
