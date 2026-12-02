/*
 * The Overview's first card, the page's subject: this week's workouts and
 * time, and the weeks in a row with a workout.
 */
import { Flame } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { formatDuration } from '@/lib/format'
import type { Streak, WeekTotals } from './weeks'

interface ThisWeekProps {
  week: WeekTotals
  streak: Streak
}

export function ThisWeek({ week, streak }: ThisWeekProps) {
  const { t, i18n } = useTranslation()
  const streakText = streak.weeks === 0
    ? t('progress.streakNone')
    : t(streak.atLeast ? 'progress.streakAtLeast' : 'progress.streak', { count: streak.weeks })

  return (
    <section aria-labelledby="this-week-title" className="border-glow flex flex-col gap-5 rounded-3xl p-5 sm:p-6">
      <h2 id="this-week-title" className="font-heading text-lg font-extrabold tracking-tight">{t('progress.thisWeek')}</h2>
      <dl className="grid grid-cols-2 gap-4">
        <div>
          <dt className="text-xs font-bold tracking-wider text-muted-foreground uppercase">{t('progress.workouts')}</dt>
          <dd className="font-heading text-2xl font-black tabular-nums sm:text-3xl">{week.workouts}</dd>
        </div>
        <div>
          <dt className="text-xs font-bold tracking-wider text-muted-foreground uppercase">{t('progress.time')}</dt>
          <dd className="font-heading text-2xl font-black tabular-nums sm:text-3xl">{formatDuration(week.seconds, i18n.language)}</dd>
        </div>
      </dl>
      <p className="flex items-center gap-2 text-sm">
        {/* Never colour alone: the text says it too */}
        <Flame aria-hidden="true" className={streak.weeks > 0 ? 'size-5 text-primary' : 'size-5 text-muted-foreground'} />
        {streakText}
      </p>
    </section>
  )
}
