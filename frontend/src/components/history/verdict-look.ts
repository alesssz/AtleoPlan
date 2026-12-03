/*
 * How a verdict against last time looks: its icon, its colour, its words.
 * Lime for better only: the same or lower is said quietly, not as a failure.
 */
import { Minus, Sparkles, TrendingDown, TrendingUp, type LucideIcon } from 'lucide-react'
import type { Verdict } from './compare'

export const VERDICT_LOOK: Record<Verdict, { icon: LucideIcon, className: string, key: `compare.${Verdict}` }> = {
  better: { icon: TrendingUp, className: 'text-primary', key: 'compare.better' },
  same: { icon: Minus, className: 'text-muted-foreground', key: 'compare.same' },
  worse: { icon: TrendingDown, className: 'text-muted-foreground', key: 'compare.worse' },
  first: { icon: Sparkles, className: 'text-muted-foreground', key: 'compare.first' },
}
