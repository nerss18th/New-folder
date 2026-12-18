import Image from 'next/image'
import { HandHelping, PackageSearch } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { TbLookDetail } from '@/lib/lost-found'

export function ItemThumb({
  item,
  className,
  sizes = '(max-width: 640px) 100vw, 33vw',
}: {
  item: TbLookDetail
  className?: string
  sizes?: string
}) {
  const Icon = item.LT_ID === 1 ? HandHelping : PackageSearch
  return (
    <div className={cn('relative overflow-hidden bg-brand-soft', className)}>
      {item.LD_Photo ? (
        <Image src={item.LD_Photo} alt={item.LD_Name} fill sizes={sizes} className="object-cover" />
      ) : (
        <div className="flex size-full items-center justify-center">
          <Icon className="size-10 text-brand/40" aria-hidden="true" />
        </div>
      )}
    </div>
  )
}
