/*
 * A personal record in words: its name, which depends on how the exercise is
 * logged ("Heaviest added weight" for a pull-up), its value as the user reads
 * it ("~107 kg", "+10 kg", "1:30", "50 in 2:20"), and the set that set it
 * when it says more ("82.5×8" under an estimated one-rep max).
 */
import type { TFunction } from 'i18next'
import type { LoggingType } from '@/api/exercises'
import type { PersonalRecord, RecordKind } from '@/api/progress'
import { durationText, formatDistance, weightIn } from '@/components/plans/plan-format'
import { loggedSetText } from '@/components/workout/set-text'
import { formatNumber, formatWeight, type WeightUnit } from '@/lib/format'

export function recordName(record: Pick<PersonalRecord, 'kind'>, loggingType: LoggingType, t: TFunction): string {
  return kindName(record.kind, loggingType, t)
}

/** A kind's name for an exercise logged that way: "Heaviest added weight" for reps. */
export function kindName(kind: RecordKind, loggingType: LoggingType, t: TFunction): string {
  if (kind === 'heaviest') return t(`progress.records.kind.heaviest.${loggingType}`)
  if (kind === 'longest') return t(`progress.records.kind.longest.${loggingType === 'distance' ? 'distance' : 'time'}`)
  return t(`progress.records.kind.${kind}`)
}

export interface RecordText {
  value: string
  /** The set behind it, when the value alone does not say it; null otherwise. */
  set: string | null
}

/** A record's set: its weight as the API's text or as a number from the phone. */
export type RecordSetValues = Omit<PersonalRecord['set'], 'weight_kg'> & { weight_kg: string | number | null }

export function recordText(record: { kind: RecordKind, set: RecordSetValues }, loggingType: LoggingType, unit: WeightUnit, language: string, t: TFunction): RecordText {
  const { set } = record
  const setText = loggedSetText(set, loggingType, unit, language)
  const kilograms = Number(set.weight_kg ?? 0)
  switch (record.kind) {
    // An estimate, whole, as on an exercise's progress
    case 'e1rm': return { value: `~${formatNumber(Math.round(weightIn(kilograms * (1 + (set.reps ?? 0) / 30), unit)), language)} ${unit}`, set: setText }
    case 'heaviest': return { value: `${loggingType === 'reps' ? '+' : ''}${formatWeight(weightIn(kilograms, unit), language, unit)}`, set: setText }
    case 'most_reps': return { value: t('history.reps', { count: set.reps ?? 0 }), set: set.weight_kg === null ? null : setText }
    case 'longest': return {
      value: loggingType === 'distance' ? formatDistance(set.distance_meters ?? 0, language) : durationText(set.duration_seconds ?? 0, language),
      set: set.weight_kg === null ? null : setText,
    }
    case 'fastest': return { value: setText, set: null }
  }
}
