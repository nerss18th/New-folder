import { CalendarDays } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatRef, formatThaiDate, lookTypeName, type TbLookDetail } from '@/lib/lost-found'
import { CategoryBadge, StatusBadge } from './status-badge'
import { ItemThumb } from './item-thumb'

export function ItemCard({ item, onSelect }: { item: TbLookDetail; onSelect: (item: TbLookDetail) => void }) {
  const closed = item.LS_ID === 5
  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className={cn(
        'group flex w-full flex-col overflow-hidden rounded-xl border bg-card text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        closed && 'opacity-75',
      )}
    >
      <div className="relative">
        <ItemThumb item={item} className={cn('aspect-[4/3] w-full', closed && 'grayscale')} />
        <span className="absolute top-3 left-3 rounded-md bg-slate-900/75 px-2 py-0.5 font-mono text-xs font-medium text-white">
          #{formatRef(item.LD_ID)}
        </span>
        <span className="absolute top-3 right-3 rounded-md bg-white/90 px-2 py-0.5 text-xs font-medium text-brand">
          {lookTypeName(item.LT_ID)}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge item={item} />
          <CategoryBadge item={item} />
        </div>
        <h3 className="leading-snug font-semibold text-pretty text-foreground group-hover:text-brand">{item.LD_Name}</h3>
        <p className="line-clamp-2 text-sm text-muted-foreground">{item.LD_Note}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-3.5" aria-hidden="true" />
            {formatThaiDate(item.LD_CreateDate)}
          </span>
        </div>
      </div>
    </button>
  )
}
