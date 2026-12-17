/*
 * How a plan's exercises are summed up on its page ("4 × 8–10 · 80 kg · 90 s",
 * warm-ups counted apart) and grouped into supersets.
 */
import type { TFunction } from 'i18next'
import type { LoggingType } from '@/api/exercises'
import type { PlanItem, PlanSet, SetType } from '@/api/plans'
import { durationText, formatDistance, formatNumber, formatSeconds, formatWeight, type WeightUnit } from '@/lib/format'
import { workingSets } from '@/lib/set-rules'
import { weightIn } from '@/lib/units'

/**
 * How many warm-up sets an exercise has, for "+ 2 warm-up".
 */
export function warmUpCount(sets: { set_type: SetType }[]): number {
  return sets.length - workingSets(sets).length
}

/**
 * What one set asks for, depending on how the exercise is logged: the reps
 * ("8–10", or "8" when both ends are the same), a time, or a distance.
 * @returns the target, or null when the set has none
 */
export function formatSetTarget(set: PlanSet, loggingType: LoggingType, language: string): string | null {
  if (loggingType === 'time') {
    return set.target_duration_seconds === null ? null : durationText(set.target_duration_seconds, language)
  }
  if (loggingType === 'distance') {
    return set.target_distance_meters === null ? null : formatDistance(set.target_distance_meters, language)
  }
  // Reps, with or without a weight. Either end may be missing in theory;
  // the backend asks for both or neither
  const { target_reps_min: min, target_reps_max: max } = set
  if (min === null && max === null) return null
  if (min === null || max === null || min === max) return formatNumber((min ?? max) as number, language)
  return `${formatNumber(min, language)}–${formatNumber(max, language)}`
}

export interface SummaryOptions {
  language: string
  weightUnit: WeightUnit
  /** The user's rest when the exercise sets none, in seconds. */
  defaultRestSeconds: number
  t: TFunction
}

/** Between the parts of `itemSummary`'s line. */
export const SUMMARY_SEPARATOR = ' · '

/**
 * The line that sums up an exercise of a plan, its parts joined by " · ":
 *
 * - the working sets and their target: "4 × 8–10". When the sets ask for
 *   different things, each one: "3 × 10/8/6". With no target at all,
 *   "3 sets". A set with no target among others reads "max";
 * - the weight, lifted, held or carried: "80 kg", or "60–80 kg" when it
 *   changes from set to set; in the user's unit;
 * - the RPE, when every set asks for the same: "RPE 8";
 * - "as fast as possible", the words of the editor's switch, for an
 *   exercise done for time (`for_time`);
 * - the rest, the exercise's own or the user's default: "90 s".
 *
 * @param item the exercise of the plan, with its sets
 * @param options language, unit, default rest and translate function
 * @returns such as "4 × 8–10 · 80 kg · 90 s"
 */
export function itemSummary(item: PlanItem, options: SummaryOptions): string {
  const { language, weightUnit, defaultRestSeconds, t } = options
  const working = workingSets(item.sets)
  const parts: string[] = []

  if (working.length > 0) {
    const targets = working.map(set => formatSetTarget(set, item.exercise.logging_type, language))
    if (targets.every(target => target === null)) {
      parts.push(t('plans.detail.setsCount', { count: working.length }))
    }
    else {
      // One distinct value: every set asks the same
      const distinct = new Set(targets)
      const shown = distinct.size === 1 ? targets[0] : targets.map(target => target ?? t('plans.detail.max')).join('/')
      parts.push(`${formatNumber(working.length, language)} × ${shown ?? t('plans.detail.max')}`)
    }
  }

  const weights = item.exercise.logging_type !== 'reps'
    ? working.flatMap(set => (set.target_weight_kg === null ? [] : [weightIn(Number(set.target_weight_kg), weightUnit)]))
    : []
  if (weights.length > 0) {
    const lightest = Math.min(...weights)
    const heaviest = Math.max(...weights)
    parts.push(lightest === heaviest
      ? formatWeight(lightest, language, weightUnit)
      : `${formatNumber(lightest, language, { maximumFractionDigits: 2 })}–${formatWeight(heaviest, language, weightUnit)}`)
  }

  const rpes = new Set(working.map(set => set.target_rpe))
  const [rpe] = rpes
  if (rpes.size === 1 && rpe !== null && rpe !== undefined) {
    parts.push(t('plans.detail.rpe', { value: formatNumber(Number(rpe), language) }))
  }

  // `=== true`: plan items stored before the field may lack it
  if (item.for_time === true) parts.push(t('plans.detail.forTime'))

  parts.push(formatSeconds(item.rest_seconds ?? defaultRestSeconds, language))

  return parts.join(SUMMARY_SEPARATOR)
}

/**
 * A run of neighbouring exercises of a day: a superset, or one exercise on
 * its own (group null).
 */
export interface ItemBlock {
  group: number | null
  items: PlanItem[]
}

/**
 * Splits a day's exercises into supersets and lone exercises, keeping the
 * order. The backend guarantees that a superset's exercises are next to each
 * other (SupersetsAreNeighbours), so a run of the same number is the whole
 * superset.
 *
 *     groups 1 1 – 2 2   →   [1: two items] [–: one item] [2: two items]
 *
 * @param items a day's exercises, in order
 */
export function groupSupersets(items: PlanItem[]): ItemBlock[] {
  const blocks: ItemBlock[] = []
  for (const item of items) {
    const last = blocks.at(-1)
    if (item.superset_group !== null && last?.group === item.superset_group) {
      last.items.push(item)
    }
    else {
      blocks.push({ group: item.superset_group, items: [item] })
    }
  }
  return blocks
}
