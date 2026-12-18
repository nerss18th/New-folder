'use client'

import { ClipboardCheck, Handshake, Inbox, Link2, ShieldCheck, User, XCircle } from 'lucide-react'
import {
  formatRef,
  formatThaiDate,
  getUser,
  isPendingApproval,
  LOOK_STEPS,
  lookTypeName,
  USER_TYPES,
  type TbLookDetail,
} from '@/lib/lost-found'
import { StatusBadge } from './status-badge'
import { ItemThumb } from './item-thumb'

export function AdminView({
  items,
  onApprove,
  onStartHandover,
  onCancel,
}: {
  items: TbLookDetail[]
  onApprove: (id: number) => void
  onStartHandover: (item: TbLookDetail) => void
  onCancel: (id: number) => void
}) {
  const byNewest = (a: TbLookDetail, b: TbLookDetail) => b.LD_CreateDate.localeCompare(a.LD_CreateDate)
  const pendingPosts = items.filter(isPendingApproval).sort(byNewest)
  const readyToReturn = items.filter((i) => i.LS_ID === 4).sort(byNewest)
  const active = items
    .filter((i) => i.LS_ID <= 3 && !isPendingApproval(i))
    .sort((a, b) => a.LS_ID - b.LS_ID || byNewest(a, b))

  return (
    <div className="flex flex-col gap-8">
      <section>
        <h1 className="text-2xl font-bold text-balance sm:text-3xl">จุดประชาสัมพันธ์ (Information Desk)</h1>
        <p className="mt-1 text-muted-foreground">ติดตามรายการตามขั้นตอน อนุมัติโพสต์ และบันทึกการส่งมอบคืนเจ้าของ</p>
        <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {LOOK_STEPS.map((s) => (
            <div key={s.LS_ID} className="rounded-xl border bg-card p-4 shadow-sm">
              <dt className="text-xs text-pretty text-muted-foreground">
                <span className="font-mono">{s.LS_ID}.</span> {s.LS_Name}
              </dt>
              <dd className="mt-1 text-2xl font-bold text-brand">{items.filter((i) => i.LS_ID === s.LS_ID).length}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="approve-heading" className="flex flex-col gap-3">
        <h2 id="approve-heading" className="flex items-center gap-2 text-lg font-semibold">
          <ShieldCheck className="size-5 text-status-pending" aria-hidden="true" />
          รออนุมัติขึ้นบอร์ด
          <span className="rounded-full bg-status-pending px-2 py-0.5 text-xs font-semibold text-white">
            {pendingPosts.length}
          </span>
        </h2>
        {pendingPosts.length === 0 ? (
          <Empty text="ไม่มีโพสต์ที่รอการอนุมัติในขณะนี้" />
        ) : (
          <ul className="flex flex-col gap-3">
            {pendingPosts.map((item) => (
              <AdminRow
                key={item.LD_ID}
                item={item}
                action={
                  <button
                    type="button"
                    onClick={() => onApprove(item.LD_ID)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-status-verified px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-600 sm:w-auto"
                  >
                    <ShieldCheck className="size-4" aria-hidden="true" />
                    อนุญาตให้โพสต์ขึ้นบอร์ด
                  </button>
                }
              />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="ready-heading" className="flex flex-col gap-3">
        <h2 id="ready-heading" className="flex items-center gap-2 text-lg font-semibold">
          <Inbox className="size-5 text-status-verified" aria-hidden="true" />
          รอส่งมอบคืน (ยืนยันรับคืนแล้ว)
          <span className="rounded-full bg-status-verified px-2 py-0.5 text-xs font-semibold text-white">
            {readyToReturn.length}
          </span>
        </h2>
        {readyToReturn.length === 0 ? (
          <Empty text="ไม่มีรายการที่รอส่งมอบคืนในขณะนี้" />
        ) : (
          <ul className="flex flex-col gap-3">
            {readyToReturn.map((item) => (
              <AdminRow
                key={item.LD_ID}
                item={item}
                highlight
                action={
                  <button
                    type="button"
                    onClick={() => onStartHandover(item)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover sm:w-auto"
                  >
                    <Handshake className="size-4" aria-hidden="true" />
                    บันทึกส่งมอบคืน
                  </button>
                }
              />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="active-heading" className="flex flex-col gap-3">
        <h2 id="active-heading" className="flex items-center gap-2 text-lg font-semibold">
          <ClipboardCheck className="size-5 text-brand" aria-hidden="true" />
          รายการที่อยู่ระหว่างดำเนินการ (ขั้นตอน 1-3)
        </h2>
        {active.length === 0 ? (
          <Empty text="ไม่มีรายการที่อยู่ระหว่างดำเนินการ" />
        ) : (
          <ul className="flex flex-col gap-3">
            {active.map((item) => (
              <AdminRow
                key={item.LD_ID}
                item={item}
                action={
                  item.LD_GroupID === null ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`ต้องการยกเลิกและปิดรายการ #${formatRef(item.LD_ID)} ใช่หรือไม่?`)) {
                          onCancel(item.LD_ID)
                        }
                      }}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold text-foreground/80 transition-colors hover:bg-muted sm:w-auto"
                    >
                      <XCircle className="size-4" aria-hidden="true" />
                      ยกเลิกรายการ
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onStartHandover(item)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-brand px-4 py-2.5 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white sm:w-auto"
                    >
                      <Handshake className="size-4" aria-hidden="true" />
                      บันทึกส่งมอบคืน
                    </button>
                  )
                }
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function AdminRow({ item, action, highlight }: { item: TbLookDetail; action: React.ReactNode; highlight?: boolean }) {
  const creator = getUser(item.LD_CreateBy)
  return (
    <li
      className={
        highlight
          ? 'flex flex-col gap-4 rounded-xl border border-status-verified/40 bg-card p-4 shadow-sm sm:flex-row sm:items-center'
          : 'flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm sm:flex-row sm:items-center'
      }
    >
      <div className="flex min-w-0 flex-1 gap-4">
        <ItemThumb item={item} className="size-20 shrink-0 rounded-lg" sizes="80px" />
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold text-brand">#{formatRef(item.LD_ID)}</span>
            <StatusBadge item={item} />
            <span className="text-xs text-muted-foreground">{lookTypeName(item.LT_ID)}</span>
            {isPendingApproval(item) && (
              <span className="inline-flex items-center gap-1 rounded-full bg-status-pending/10 px-2 py-0.5 text-xs font-medium text-orange-700">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                รออนุมัติ
              </span>
            )}
          </div>
          <p className="font-semibold text-pretty">{item.LD_Name}</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span>{formatThaiDate(item.LD_CreateDate, true)}</span>
            <span className="inline-flex items-center gap-1">
              <User className="size-3.5" aria-hidden="true" />
              {creator ? `${creator.FullName} (${creator.Code})` : '-'} · {USER_TYPES[item.LD_CreateType]}
            </span>
            {item.LD_GroupID !== null && (
              <span className="inline-flex items-center gap-1">
                <Link2 className="size-3.5" aria-hidden="true" />
                กลุ่ม {item.LD_GroupID}
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="shrink-0">{action}</div>
    </li>
  )
}

function Empty({ text }: { text: string }) {
  return (
    <p className="rounded-xl border border-dashed bg-card px-4 py-8 text-center text-sm text-muted-foreground">{text}</p>
  )
}
