/*
 * An exercise's measure over time, a line from the oldest workout to the
 * latest. Loaded lazily with Recharts, as WeeksChart; hidden from screen
 * readers, which read the workouts' list beside it.
 */
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from 'recharts'

export interface ExercisePoint {
  /** The day, "20 Nov". */
  label: string
  /** The measure in the units shown: kilograms or pounds, reps, seconds, metres. */
  value: number
  /** "~96 kg · 82.5 × 8", shown when a point is tapped or hovered. */
  summary: string
}

export default function ExerciseChart({ points }: { points: ExercisePoint[] }) {
  return (
    <div aria-hidden="true" className="h-52 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={24} tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} />
          <YAxis domain={['auto', 'auto']} allowDecimals={false} tickLine={false} axisLine={false} width={36} tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} />
          <Tooltip cursor={{ stroke: 'var(--muted-foreground)' }} content={PointTooltip} />
          <Line type="monotone" dataKey="value" stroke="var(--primary)" strokeWidth={2.5} dot={{ r: 3, fill: 'var(--primary)' }} activeDot={{ r: 5 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

function PointTooltip({ active, payload }: TooltipContentProps) {
  const point = payload?.[0]?.payload as ExercisePoint | undefined
  if (!active || !point) return null
  return (
    <div className="rounded-xl border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md">
      <p className="font-semibold">{point.label}</p>
      <p className="text-muted-foreground">{point.summary}</p>
    </div>
  )
}
