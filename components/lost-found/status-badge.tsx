import { cn } from '@/lib/utils'
import { STEP_META, stepLabel, type TbLookDetail } from '@/lib/lost-found'

export function StatusBadge({ item, className }: { item: TbLookDetail; className?: string }) {
  const meta = STEP_META[item.LS_ID]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset',
        meta.className,
        className,
      )}
    >
      <span className={cn('size-1.5 rounded-full', meta.dotClassName)} aria-hidden="true" />
      <span className="font-mono">{item.LS_ID}</span>
      {stepLabel(item)}
    </span>
  )
}
