/* How an exercise's last workout went: an icon and a word, never colour alone. */
import { useTranslation } from 'react-i18next'
import type { Verdict } from '@/components/history/compare'
import { VERDICT_LOOK } from '@/components/history/verdict-look'
import { cn } from '@/lib/utils'

export function VerdictMark({ verdict, className }: { verdict: Verdict | null, className?: string }) {
  const { t } = useTranslation()
  if (verdict === null) return null
  const look = VERDICT_LOOK[verdict]
  return (
    <span className={cn('flex shrink-0 items-center gap-1 text-xs font-bold whitespace-nowrap', look.className, className)}>
      <look.icon aria-hidden="true" className="size-3.5" />
      {t(look.key)}
    </span>
  )
}
