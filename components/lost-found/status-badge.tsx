import { Tag } from 'lucide-react'
import { cn } from '@/lib/utils'
import { categoryName, categoryOf, STEP_META, stepLabel, type TbLookDetail } from '@/lib/lost-found'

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

export function CategoryBadge({ item, className }: { item: TbLookDetail; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200 ring-inset',
        className,
      )}
    >
      <Tag className="size-3" aria-hidden="true" />
      {categoryName(categoryOf(item))}
    </span>
  )
}
