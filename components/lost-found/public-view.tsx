'use client'

import { useMemo, useState } from 'react'
import { Plus, Search, SearchX } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  formatRef,
  isVisibleToPublic,
  LOOK_STEPS,
  LOOK_TYPES,
  STEP_META,
  type LookStepId,
  type LookTypeId,
  type TbLookDetail,
} from '@/lib/lost-found'
import { ItemCard } from './item-card'
import { ItemDetailModal } from './item-detail-modal'

type StepFilter = 'all' | LookStepId
type TypeFilter = 'all' | LookTypeId

export function PublicView({
  items,
  onReport,
  onMatch,
  onConfirm,
}: {
  items: TbLookDetail[]
  onReport: () => void
  onMatch: (id: number, otherId: number) => void
  onConfirm: (id: number) => void
}) {
  const [query, setQuery] = useState('')
  const [step, setStep] = useState<StepFilter>('all')
  const [lookType, setLookType] = useState<TypeFilter>('all')
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const selected = items.find((i) => i.LD_ID === selectedId) ?? null

  // รายการที่รออนุมัติจะไม่ถูกเผยแพร่บนกระดานสาธารณะ
  const visible = useMemo(() => items.filter(isVisibleToPublic), [items])

  const typed = useMemo(
    () => visible.filter((i) => lookType === 'all' || i.LT_ID === lookType),
    [visible, lookType],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^#/, '')
    return typed
      .filter((i) => step === 'all' || i.LS_ID === step)
      .filter((i) => !q || i.LD_Name.toLowerCase().includes(q) || formatRef(i.LD_ID).toLowerCase().includes(q))
      .sort((a, b) => {
        if ((a.LS_ID === 5) !== (b.LS_ID === 5)) return a.LS_ID === 5 ? 1 : -1
        return b.LD_CreateDate.localeCompare(a.LD_CreateDate)
      })
  }, [typed, query, step])

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: typed.length }
    for (const s of LOOK_STEPS) c[s.LS_ID] = typed.filter((i) => i.LS_ID === s.LS_ID).length
    return c
  }, [typed])

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-balance text-foreground sm:text-3xl">กระดานข่าวของหาย & เก็บของได้</h1>
          <p className="mt-1 text-pretty text-muted-foreground">
            ทำของหายหรือเก็บของได้ภายในมหาวิทยาลัย? ตรวจสอบหรือแจ้งเรื่องได้ที่นี่
          </p>
        </div>
        <button
          type="button"
          onClick={onReport}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-hover"
        >
          <Plus className="size-4" aria-hidden="true" />
          แจ้งของหาย / เก็บของได้
        </button>
      </section>

      <section aria-label="ค้นหาและกรอง" className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <label htmlFor="search" className="sr-only">
              ค้นหาสิ่งของ
            </label>
            <input
              id="search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาชื่อสิ่งของ หรือรหัสอ้างอิง เช่น #NCU-001"
              className="w-full rounded-lg border border-input bg-white py-2.5 pr-3 pl-9 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
          </div>
          <label htmlFor="type-filter" className="sr-only">
            กรองตามประเภท
          </label>
          <select
            id="type-filter"
            value={lookType}
            onChange={(e) => setLookType(e.target.value === 'all' ? 'all' : (Number(e.target.value) as LookTypeId))}
            className="rounded-lg border border-input bg-white px-3 py-2.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 md:w-56"
          >
            <option value="all">ทุกประเภท</option>
            {LOOK_TYPES.map((t) => (
              <option key={t.LT_ID} value={t.LT_ID}>
                {t.LT_Name}
              </option>
            ))}
          </select>
        </div>
        <div role="group" aria-label="กรองตามขั้นตอน" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {(['all', ...LOOK_STEPS.map((s) => s.LS_ID)] as StepFilter[]).map((s) => {
            const active = step === s
            const label = s === 'all' ? 'ทั้งหมด' : LOOK_STEPS[s - 1].LS_Name
            return (
              <button
                key={s}
                type="button"
                aria-pressed={active}
                onClick={() => setStep(s)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors',
                  active ? 'border-brand bg-brand text-white' : 'bg-white text-foreground/80 hover:bg-muted',
                )}
              >
                {s !== 'all' && (
                  <span className={cn('size-2 rounded-full', STEP_META[s].dotClassName)} aria-hidden="true" />
                )}
                {s !== 'all' && <span className="font-mono text-xs opacity-70">{s}</span>}
                {label}
                <span className={cn('rounded-full px-1.5 text-xs', active ? 'bg-white/20' : 'bg-muted')}>
                  {counts[s]}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      <p className="text-sm text-muted-foreground" aria-live="polite">
        พบ {filtered.length} รายการ
      </p>

      {filtered.length > 0 ? (
        <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <li key={item.LD_ID} className="flex">
              <ItemCard item={item} onSelect={(i) => setSelectedId(i.LD_ID)} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed bg-card px-6 py-16 text-center">
          <SearchX className="size-10 text-muted-foreground" aria-hidden="true" />
          <p className="font-medium">ไม่พบรายการที่ตรงกับการค้นหา</p>
          <p className="text-sm text-muted-foreground">ลองเปลี่ยนคำค้นหา หรือตัวกรองขั้นตอน/ประเภท</p>
        </div>
      )}

      <ItemDetailModal
        item={selected}
        items={items}
        onClose={() => setSelectedId(null)}
        onMatch={onMatch}
        onConfirm={onConfirm}
      />
    </div>
  )
}
