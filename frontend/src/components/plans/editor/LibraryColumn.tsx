/*
 * The plan editor's library on a wide screen, beside the days (D1.4.8): a
 * row's "+" adds its exercise to the open day at once, a check marks those
 * already in it. The picker's body, kept in sight, rather than a window to
 * open for each exercise. Adding one at a time, without dragging across: the
 * day's own order is still set by dragging inside it.
 */
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Exercise } from '@/api/exercises'
import { PickerBody } from './ExercisePicker'

interface LibraryColumnProps {
  /** The open day's name, which the "+" names. */
  dayName: string
  /** The exercises' ids already in the open day. */
  inDay: number[]
  /** True when the open day is full. */
  full: boolean
  /** Adds the exercises to the open day. */
  onAdd: (exercises: Exercise[]) => void
}

export function LibraryColumn({ dayName, inDay, full, onAdd }: LibraryColumnProps) {
  const { t } = useTranslation()
  const [creating, setCreating] = useState(false)
  // For a screen reader: the day grows out of its sight
  const [announced, setAnnounced] = useState('')

  function add(exercises: Exercise[]) {
    onAdd(exercises)
    setCreating(false)
    setAnnounced(t('plans.editor.library.added', { name: exercises.map(exercise => exercise.name).join(', '), day: dayName }))
  }

  return (
    // Sticks under the top while the day scrolls, its list scrolling inside;
    // the room left keeps it clear of the save bar at the bottom
    <section aria-labelledby="library-title" className="sticky top-6 flex max-h-[calc(100dvh-10rem)] min-h-96 flex-col gap-4 rounded-3xl border bg-card/60 p-4">
      <div>
        <h2 id="library-title" className="font-heading text-lg font-extrabold tracking-tight">{t('plans.editor.library.title')}</h2>
        <p className="text-sm text-muted-foreground">
          {full ? t('plans.editor.library.full', { day: dayName }) : t('plans.editor.library.hint', { day: dayName })}
        </p>
      </div>
      <PickerBody
        pick={{
          kind: 'one',
          addLabel: exercise => t(inDay.includes(exercise.id) ? 'plans.editor.library.addAgain' : 'plans.editor.library.add', { name: exercise.name, day: dayName }),
          added: exercise => inDay.includes(exercise.id),
          disabled: full,
        }}
        creating={creating}
        onCreatingChange={setCreating}
        onAdd={add}
      />
      <p aria-live="polite" className="sr-only">{announced}</p>
    </section>
  )
}
