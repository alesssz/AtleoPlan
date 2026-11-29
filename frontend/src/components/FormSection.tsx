/*
 * One section of a form with sections (D1.5): its title and what it is for on
 * the left, its fields on the right, once the form is 48rem wide; one column
 * below, on a phone or inside a window. The form is the `@container`, so the
 * same form lays itself out on a page and in a dialog. Sections go one after
 * the other in a `divide-y` parent.
 *
 * Forms of two or three fields (signing in) and settings saved one by one
 * (Profile) do not use it.
 */
import { useId, type ReactNode } from 'react'

interface FormSectionProps {
  title: string
  /** What the section is for, read with its fields by screen readers. */
  description?: ReactNode
  children: ReactNode
}

export function FormSection({ title, description, children }: FormSectionProps) {
  const titleId = useId()
  const descriptionId = useId()

  return (
    <section
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      className="grid gap-4 py-6 first:pt-0 last:pb-0 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @3xl:gap-10"
    >
      <div>
        <h2 id={titleId} className="text-lg font-bold">{title}</h2>
        {description && <p id={descriptionId} className="mt-1 max-w-prose text-sm text-muted-foreground">{description}</p>}
      </div>
      <div className="flex min-w-0 flex-col gap-4">{children}</div>
    </section>
  )
}
