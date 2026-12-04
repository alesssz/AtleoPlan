import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'

/** Under a list shown a page at a time (useShownCount), while some is hidden. */
export function ShowMoreButton({ total, shown, onClick }: { total: number, shown: number, onClick: () => void }) {
  const { t } = useTranslation()
  if (total <= shown) return null
  return (
    <Button variant="outline" size="xl" className="self-center" onClick={onClick}>
      {t('progress.exercises.showMore', { count: total - shown })}
    </Button>
  )
}
