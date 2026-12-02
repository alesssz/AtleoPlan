/*
 * The last weeks as bars of workouts, this week's brighter. Recharts is
 * loaded with this file only, which the Overview imports lazily: the app
 * starts without it. Hidden from screen readers, which read the same numbers
 * from the list beside it (WeeksSection).
 */
import { Bar, BarChart, Rectangle, ResponsiveContainer, Tooltip, XAxis, YAxis, type BarShapeProps, type TooltipContentProps } from 'recharts'

export interface WeekBar {
  label: string
  workouts: number
  /** "3 workouts · 2 h 15 min", shown when a bar is tapped or hovered. */
  summary: string
  current: boolean
}

export default function WeeksChart({ weeks }: { weeks: WeekBar[] }) {
  return (
    <div aria-hidden="true" className="h-44 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={weeks} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
          {/* Every other label: twelve do not fit a phone */}
          <XAxis dataKey="label" tickLine={false} axisLine={false} interval={1} tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={24} tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} />
          <Tooltip cursor={{ fill: 'var(--muted)' }} content={WeekTooltip} />
          <Bar dataKey="workouts" radius={[6, 6, 0, 0]} isAnimationActive={false} shape={WeekShape} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/** This week's bar in full lime, the others fainter. */
function WeekShape(props: BarShapeProps) {
  const current = (props.payload as WeekBar | undefined)?.current === true
  return <Rectangle {...props} fill={current ? 'var(--primary)' : 'color-mix(in oklab, var(--primary) 45%, transparent)'} />
}

function WeekTooltip({ active, payload }: TooltipContentProps) {
  const week = payload?.[0]?.payload as WeekBar | undefined
  if (!active || !week) return null
  return (
    <div className="rounded-xl border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md">
      <p className="font-semibold">{week.label}</p>
      <p className="text-muted-foreground">{week.summary}</p>
    </div>
  )
}
