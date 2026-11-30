/*
 * A plan's days, one open at a time, on the plan's page and in the editor.
 * Tabs that share their row (D1.5) while they are few; from MANY_DAYS a menu
 * between ‹ and › instead, since fourteen tabs each end as "Day 1 – …" and
 * run off the row. The arrows go round, as the plan does: after the last day
 * comes the first.
 */
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { FillTabsList, FillTabsTrigger } from '@/components/FillTabs'
import { Button } from '@/components/ui/button'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Tabs, TabsContent } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

/** From this many days, a menu instead of tabs; Home's card switches at the same count. */
export const MANY_DAYS = 7

export interface DayTab {
  id: string
  name: string
  /** A red dot on its tab, "needs fixing" in the menu. */
  invalid?: boolean
}

interface DayTabsProps<T extends DayTab> {
  days: T[]
  /** The open day's index, from 0. */
  open: number
  onOpen: (index: number) => void
  /** The tabs' or the menu's name, for screen readers. */
  label: string
  /** What belongs to the open day, after the days: Start, Add. */
  actions?: ReactNode
  /** Between the row and the day: a reason Start is disabled. */
  note?: ReactNode
  /** The row of days and actions. */
  rowClassName?: string
  /** The tabs, or the menu with its arrows, within the row. */
  pickerClassName?: string
  panelClassName?: string
  renderDay: (day: T, index: number) => ReactNode
}

export function DayTabs<T extends DayTab>(props: DayTabsProps<T>) {
  const { days, open, onOpen, label, actions, note, rowClassName, pickerClassName, panelClassName, renderDay } = props
  const { t } = useTranslation()
  const dot = <span className="size-2 shrink-0 rounded-full bg-destructive"><span className="sr-only">{t('plans.editor.invalid')}</span></span>

  if (days.length < MANY_DAYS) {
    return (
      <Tabs value={String(open)} onValueChange={value => onOpen(Number(value))}>
        <div className={rowClassName}>
          <FillTabsList aria-label={label} className={pickerClassName}>
            {days.map((day, index) => (
              <FillTabsTrigger key={day.id} value={String(index)} label={day.name}>
                {day.invalid && dot}
              </FillTabsTrigger>
            ))}
          </FillTabsList>
          {actions}
        </div>
        {note}
        {days.map((day, index) => (
          <TabsContent key={day.id} value={String(index)} className={panelClassName}>{renderDay(day, index)}</TabsContent>
        ))}
      </Tabs>
    )
  }

  const step = (by: number) => onOpen((open + by + days.length) % days.length)
  const day = days[open]
  return (
    <div className="flex flex-col gap-2">
      <div className={rowClassName}>
        <div className={cn('flex min-w-0 items-center gap-2', pickerClassName)}>
          <Button variant="outline" size="icon-xl" aria-label={t('plans.dayTabs.previous')} onClick={() => step(-1)}>
            <ChevronLeft aria-hidden="true" />
          </Button>
          <NativeSelect
            aria-label={label}
            value={String(open)}
            onChange={event => onOpen(Number(event.target.value))}
            className="min-w-0 flex-1 [&_select]:h-12 [&_select]:rounded-xl [&_select]:text-base [&_select]:font-semibold"
          >
            {days.map((entry, index) => (
              <NativeSelectOption key={entry.id} value={String(index)}>
                {entry.invalid ? `${entry.name} · ${t('plans.dayTabs.invalid')}` : entry.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <Button variant="outline" size="icon-xl" aria-label={t('plans.dayTabs.next')} onClick={() => step(1)}>
            <ChevronRight aria-hidden="true" />
          </Button>
          {/* As wide as its longest, "14 of 14", so the menu keeps its width */}
          <span className="grid shrink-0 justify-items-end text-sm text-muted-foreground tabular-nums max-sm:hidden">
            <span className="[grid-area:1/1]">{t('plans.dayTabs.position', { day: open + 1, count: days.length })}</span>
            <span aria-hidden="true" className="invisible [grid-area:1/1]">{t('plans.dayTabs.position', { day: days.length, count: days.length })}</span>
          </span>
        </div>
        {actions}
      </div>
      {note}
      {day && <div role="group" aria-label={day.name} className={panelClassName}>{renderDay(day, open)}</div>}
    </div>
  )
}
