/*
 * Progress's Records tab (`/progress/records`): every exercise's current
 * records (D2.8), the exercise with the latest record first, 15 at a time,
 * with the same search as the Exercises tab. A record's day opens its
 * workout; the exercise's name, its progress.
 */
import { Trophy } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useCurrentUser } from '@/api/auth'
import { useRecords } from '@/api/progress'
import { EmptyState } from '@/components/EmptyState'
import { ExerciseSearchBox } from '@/components/exercises/ExerciseSearchBox'
import { EstimatedMaxInfo } from '@/components/progress/EstimatedMaxInfo'
import { recordName, recordText } from '@/components/progress/record-text'
import { RecentRecords } from '@/components/progress/RecentRecords'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { folded } from '@/lib/folded'
import { twoSpan } from '@/lib/last-row'
import { shownData } from '@/lib/shown-data'
import { cn } from '@/lib/utils'

const PAGE = 15

export function ProgressRecordsPage() {
  const { t, i18n } = useTranslation()
  const language = i18n.language
  const query = useRecords(language)
  const records = shownData(query)
  const unit = useCurrentUser().data?.weight_unit ?? 'kg'
  const [search, setSearch] = useState('')
  const [shown, setShown] = useState(PAGE)
  const date = new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', year: 'numeric' })

  if (query.isPending) {
    return (
      <div role="status" className="flex flex-col gap-3">
        {[0, 1, 2].map(row => <Skeleton key={row} className="h-28 w-full rounded-2xl" />)}
        <span className="sr-only">{t('progress.loading')}</span>
      </div>
    )
  }

  if (records === undefined) {
    return (
      <div role="alert" className="flex flex-col items-start gap-4">
        <p>{t('progress.loadError')}</p>
        <Button variant="outline" size="xl" onClick={() => void query.refetch()}>{t('server.retry')}</Button>
      </div>
    )
  }

  if (records.exercises.length === 0) {
    return <EmptyState icon={Trophy} title={t('progress.records.emptyTitle')} description={t('progress.records.emptyText')} />
  }

  /** A new search starts from the first page. */
  function searchFor(value: string) {
    setSearch(value)
    setShown(PAGE)
  }

  const wanted = folded(search.trim())
  const matching = records.exercises.filter(({ exercise }) => wanted === '' || [exercise.name, ...exercise.aliases].some(name => folded(name).includes(wanted)))

  return (
    <div className="@container flex flex-col gap-4">
      {wanted === '' && <RecentRecords />}
      <ExerciseSearchBox value={search} onChange={searchFor} searching={false} />
      {matching.length === 0 && <p className="text-muted-foreground">{t('progress.exercises.noMatch')}</p>}

      {/* A row's cards as tall as each other, an odd last one the whole row */}
      <ul className="grid gap-3 @2xl:grid-cols-2">
        {matching.slice(0, shown).map(({ exercise, records: own }, index, page) => (
          <li key={exercise.id} className={cn('flex flex-col gap-2 rounded-2xl border bg-card/60 p-4', twoSpan(index, page.length))}>
            <Link to={`/progress/exercises/${exercise.id}`} className="truncate font-semibold hover:text-primary">{exercise.name}</Link>
            <dl className="flex flex-col gap-2">
              {own.map((record) => {
                const text = recordText(record, exercise.logging_type, unit, language, t)
                return (
                  <div key={record.kind} className="flex items-baseline justify-between gap-3">
                    <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      {recordName(record, exercise.logging_type, t)}
                      {record.kind === 'e1rm' && <EstimatedMaxInfo />}
                    </dt>
                    <dd className="text-right">
                      <span className="font-heading font-black tabular-nums">{text.value}</span>
                      <Link to={`/progress/history/${record.session.id}`} className="block text-xs text-muted-foreground hover:text-foreground">
                        {[text.set, date.format(new Date(record.session.started_at))].filter(Boolean).join(' · ')}
                      </Link>
                    </dd>
                  </div>
                )
              })}
            </dl>
          </li>
        ))}
      </ul>

      {matching.length > shown && (
        <Button variant="outline" size="xl" className="self-center" onClick={() => setShown(count => count + PAGE)}>
          {t('progress.exercises.showMore', { count: matching.length - shown })}
        </Button>
      )}
    </div>
  )
}
