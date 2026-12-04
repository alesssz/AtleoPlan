/*
 * The last records broken (D2.8), on Progress's Overview and on Home: a
 * trophy, the exercise, the record and its day, which opens that workout.
 * Nothing at all before the first one: an empty card would only say "not
 * yet".
 */
import { Trophy } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useCurrentUser } from '@/api/auth'
import { useRecords } from '@/api/progress'
import { shownData } from '@/lib/shown-data'
import { cn } from '@/lib/utils'
import { EstimatedMaxInfo } from './EstimatedMaxInfo'
import { recordName, recordText } from './record-text'

const SHOWN = 3

export function RecentRecords({ className }: { className?: string }) {
  const { t, i18n } = useTranslation()
  const language = i18n.language
  const records = shownData(useRecords(language))
  const unit = useCurrentUser().data?.weight_unit ?? 'kg'
  const date = new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short' })
  const recent = records?.recent.slice(0, SHOWN) ?? []

  if (recent.length === 0) return null

  return (
    <section aria-labelledby="recent-records-title" className={cn('flex flex-col gap-3 rounded-3xl border bg-card/60 p-5 sm:p-6', className)}>
      <h2 id="recent-records-title" className="font-heading text-lg font-extrabold tracking-tight">{t('progress.records.recentTitle')}</h2>
      <ul className="flex flex-col divide-y divide-border">
        {recent.map((record) => {
          const loggingType = record.exercise.logging_type
          const text = recordText(record, loggingType, unit, language, t)
          return (
            // The name's link stretched over the row, so the whole row opens the
            // workout and the ⓘ, above it, stays a button of its own
            <li key={`${record.exercise.id}-${record.kind}-${record.session.id}`} className="relative flex min-h-12 items-center gap-3 py-2.5">
              {/* Never colour alone: the record's name says it too */}
              <Trophy aria-hidden="true" className="size-5 shrink-0 text-success" />
              <span className="min-w-0 flex-1">
                <Link to={`/progress/history/${record.session.id}`} className="block truncate font-semibold after:absolute after:inset-0">{record.exercise.name}</Link>
                <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <span className="truncate">{`${recordName(record, loggingType, t)} · ${text.value}`}</span>
                  {record.kind === 'e1rm' && <EstimatedMaxInfo />}
                </span>
              </span>
              <span className="shrink-0 text-sm text-muted-foreground">{date.format(new Date(record.session.started_at))}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
