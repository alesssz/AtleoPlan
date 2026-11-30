/*
 * One day's exercises in the plan editor: reordered by dragging (pointer or
 * keyboard), and joined into supersets from a selection: each row has its
 * tick, and a bar under the list, once something is ticked, joins them. Add is
 * on the days' row (EditorDays).
 */
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from '@dnd-kit/core'
import { restrictToVerticalAxis } from '@dnd-kit/modifiers'
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Link2 } from 'lucide-react'
import { useState, type Dispatch } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import type { WeightUnit } from '@/lib/format'
import type { DraftAction, DraftDay } from '../plan-draft'
import { EditorItem } from './EditorItem'

interface EditorDayProps {
  /** The day. */
  day: DraftDay
  /** Its index among the plan's days. */
  dayIndex: number
  /** Every day of the plan, for "Move to another day". */
  days: DraftDay[]
  /** Sends an action to the editor's reducer. */
  dispatch: Dispatch<DraftAction>
  /** The translated error of a field, by its path; undefined when none. */
  errorOf: (path: string) => string | undefined
  /** The user's weight unit. */
  unit: WeightUnit
  /** Whether the user wants the RPE field (Profile, `show_rpe`). */
  showRpe: boolean
  /** The user's default rest, in seconds. */
  defaultRestSeconds: number
  /** The interface's language. */
  language: string
}

export function EditorDay({ day, dayIndex, days, dispatch, errorOf, unit, showRpe, defaultRestSeconds, language }: EditorDayProps) {
  const { t } = useTranslation()
  const [chosen, setChosen] = useState<string[]>([])
  // A superset needs two: with one exercise there is nothing to tick
  const selecting = day.items.length >= 2
  const [open, setOpen] = useState<string[]>([])

  // 5 px of movement before a drag starts, so a tap on the handle is not one
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function nameOf(id: string | number): string {
    return day.items.find(item => item.id === id)?.exercise.name ?? ''
  }

  /** From 1, for the announcements. */
  function positionOf(id: string | number): number {
    return day.items.findIndex(item => item.id === id) + 1
  }

  // dnd-kit's own announcements are English
  const announcements: Announcements = {
    onDragStart: ({ active }) => t('plans.editor.dnd.pickedUp', { name: nameOf(active.id) }),
    onDragOver: ({ active, over }) => over ? t('plans.editor.dnd.movedOver', { name: nameOf(active.id), position: positionOf(over.id), total: day.items.length }) : undefined,
    onDragEnd: ({ active, over }) => over ? t('plans.editor.dnd.dropped', { name: nameOf(active.id), position: positionOf(over.id), total: day.items.length }) : undefined,
    onDragCancel: ({ active }) => t('plans.editor.dnd.cancelled', { name: nameOf(active.id) }),
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    const from = day.items.findIndex(item => item.id === active.id)
    const to = day.items.findIndex(item => item.id === over.id)
    dispatch({ type: 'moveItem', day: dayIndex, from, to })
  }

  function join() {
    const indexes = chosen.map(id => day.items.findIndex(item => item.id === id))
    dispatch({ type: 'joinSuperset', day: dayIndex, items: indexes })
    setChosen([])
  }

  return (
    <div className="flex flex-col gap-4">
      {day.items.length === 0
        ? <p className="text-muted-foreground">{t('plans.editor.noItems')}</p>
        : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              modifiers={[restrictToVerticalAxis]}
              onDragEnd={onDragEnd}
              accessibility={{ announcements, screenReaderInstructions: { draggable: t('plans.editor.dnd.instructions') } }}
            >
              <SortableContext items={day.items.map(item => item.id)} strategy={verticalListSortingStrategy}>
                <ul className="flex flex-col gap-2">
                  {day.items.map((item, index) => (
                    <EditorItem
                      key={item.id}
                      item={item}
                      at={{ day: dayIndex, item: index }}
                      days={days}
                      dispatch={dispatch}
                      errorOf={errorOf}
                      unit={unit}
                      showRpe={showRpe}
                      defaultRestSeconds={defaultRestSeconds}
                      language={language}
                      open={open.includes(item.id)}
                      onToggle={() => setOpen(ids => (ids.includes(item.id) ? ids.filter(id => id !== item.id) : [...ids, item.id]))}
                      selecting={selecting}
                      chosen={chosen.includes(item.id)}
                      onChoose={choose => setChosen(ids => (choose ? [...ids, item.id] : ids.filter(id => id !== item.id)))}
                    />
                  ))}
                </ul>
              </SortableContext>
            </DndContext>
          )}

      {/* Only while something is ticked: the superset is made from a selection */}
      {chosen.length > 0 && (
        <div role="region" aria-label={t('plans.editor.selection')} className="flex flex-wrap items-center gap-3 rounded-2xl border border-primary/40 bg-primary/5 p-3">
          <p className="mr-auto px-1 text-sm">
            {chosen.length < 2 ? t('plans.editor.selectHint') : t('plans.editor.selected', { count: chosen.length })}
          </p>
          <Button size="xl" variant="outline" onClick={() => setChosen([])}>
            {t('plans.editor.selectDone')}
          </Button>
          <Button size="xl" variant="outline" disabled={chosen.length < 2} onClick={join}>
            <Link2 aria-hidden="true" />
            {t('plans.editor.joinSuperset', { number: chosen.length })}
          </Button>
        </div>
      )}
    </div>
  )
}
