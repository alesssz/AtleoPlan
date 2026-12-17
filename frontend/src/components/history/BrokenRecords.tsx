/*
 * The personal records a workout broke (D1.4.10), under its numbers in the
 * summary and on its page in history: a trophy, the exercise, the record and
 * its value. Nothing when it broke none.
 */
import { Trophy } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { Exercise } from '@/api/exercises'
import type { RecordKind } from '@/api/progress'
import { EstimatedMaxInfo } from '@/components/progress/EstimatedMaxInfo'
import { recordName, recordText } from '@/components/progress/record-text'
import type { WeightUnit } from '@/lib/format'
import type { SetValues } from '@/lib/set-rules'

export interface BrokenRecordRow {
  kind: RecordKind
  set: SetValues
  exercise: Pick<Exercise, 'id' | 'name' | 'logging_type'>
}

export function BrokenRecords({ records, unit }: { records: readonly BrokenRecordRow[], unit: WeightUnit }) {
  const { t, i18n } = useTranslation()
  if (records.length === 0) return null

  return (
    <section aria-labelledby="broken-records-title" className="flex flex-col gap-2">
      <h3 id="broken-records-title" className="flex items-center gap-2 text-sm font-bold text-success">
        <Trophy aria-hidden="true" className="size-4" />
        {t('summary.records', { count: records.length })}
      </h3>
      <ul className="flex flex-col gap-1.5 text-sm">
        {records.map(({ exercise, kind, set }) => (
          <li key={`${exercise.id}-${kind}`} className="flex flex-col">
            <span className="font-semibold">{exercise.name}</span>
            <span className="flex items-center gap-1.5 text-muted-foreground tabular-nums">
              {`${recordName({ kind }, exercise.logging_type, t)} · ${recordText({ kind, set }, exercise.logging_type, unit, i18n.language, t).value}`}
              {kind === 'e1rm' && <EstimatedMaxInfo />}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
