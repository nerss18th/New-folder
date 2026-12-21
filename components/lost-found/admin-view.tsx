'use client'

import { useState } from 'react'
import { ClipboardCheck, Eye, Handshake, Inbox, Link2, ShieldCheck, User, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  formatRef,
  formatThaiDate,
  getUser,
  isPendingApproval,
  LOOK_STEPS,
  lookTypeName,
  REJECT_REASONS,
  USER_TYPES,
  type TbLookDetail,
} from '@/lib/lost-found'
import { Modal } from './modal'
import { ItemDetailModal } from './item-detail-modal'
import { StatusBadge } from './status-badge'
import { ItemThumb } from './item-thumb'

export function AdminView({
  items,
  onApprove,
  onReject,
  onStartHandover,
  onCancel,
  onMatch,
  onConfirm,
}: {
  items: TbLookDetail[]
  onApprove: (id: number) => void
  onReject: (id: number, reason: string) => void
  onStartHandover: (item: TbLookDetail) => void
  onCancel: (id: number) => void
  onMatch: (id: number, otherId: number) => void
  onConfirm: (id: number) => void
}) {
  const [rejecting, setRejecting] = useState<TbLookDetail | null>(null)
  const [detailId, setDetailId] = useState<number | null>(null)
  const detail = items.find((i) => i.LD_ID === detailId) ?? null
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

      <section
        aria-labelledby="approve-heading"
        className={cn(
          'flex flex-col gap-3',
          pendingPosts.length > 0 && 'rounded-2xl border-2 border-status-pending/40 bg-status-pending/5 p-4',
        )}
      >
        <h2 id="approve-heading" className="flex items-center gap-2 text-xl font-bold text-orange-700">
          <ShieldCheck className="size-6 text-status-pending" aria-hidden="true" />
          รออนุมัติขึ้นบอร์ด
          <span className="inline-flex min-w-7 items-center justify-center rounded-full bg-status-pending px-2.5 py-0.5 text-base font-bold text-white tabular-nums">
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
                onOpen={() => setDetailId(item.LD_ID)}
                action={
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => onApprove(item.LD_ID)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-status-verified px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-600 sm:w-auto"
                    >
                      <ShieldCheck className="size-4" aria-hidden="true" />
                      อนุญาตให้โพสต์ขึ้นบอร์ด
                    </button>
                    <button
                      type="button"
                      onClick={() => setRejecting(item)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-status-lost/40 px-4 py-2.5 text-sm font-semibold text-red-700 transition-colors hover:bg-status-lost/10 sm:w-auto"
                    >
                      <XCircle className="size-4" aria-hidden="true" />
                      ไม่อนุมัติ
                    </button>
                  </div>
                }
              />
            ))}
          </ul>
        )}
      </section>

      <section
        aria-labelledby="ready-heading"
        className={cn(
          'flex flex-col gap-3',
          readyToReturn.length > 0 && 'rounded-2xl border-2 border-status-verified/40 bg-status-verified/5 p-4',
        )}
      >
        <h2 id="ready-heading" className="flex items-center gap-2 text-xl font-bold text-emerald-700">
          <Inbox className="size-6 text-status-verified" aria-hidden="true" />
          รอส่งมอบคืน (ยืนยันรับคืนแล้ว)
          <span className="inline-flex min-w-7 items-center justify-center rounded-full bg-status-verified px-2.5 py-0.5 text-base font-bold text-white tabular-nums">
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
                onOpen={() => setDetailId(item.LD_ID)}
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
                onOpen={() => setDetailId(item.LD_ID)}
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

      <ItemDetailModal
        item={detail}
        items={items}
        viewerRole="admin"
        onClose={() => setDetailId(null)}
        onMatch={onMatch}
        onConfirm={onConfirm}
        onApprove={(id) => {
          onApprove(id)
          setDetailId(null)
        }}
        onReject={(target) => {
          setDetailId(null)
          setRejecting(target)
        }}
      />

      <RejectModal
        item={rejecting}
        onClose={() => setRejecting(null)}
        onConfirm={(reason) => {
          if (rejecting) onReject(rejecting.LD_ID, reason)
          setRejecting(null)
        }}
      />
    </div>
  )
}

function RejectModal({
  item,
  onClose,
  onConfirm,
}: {
  item: TbLookDetail | null
  onClose: () => void
  onConfirm: (reason: string) => void
}) {
  const [preset, setPreset] = useState(REJECT_REASONS[0])
  const [other, setOther] = useState('')
  const isOther = preset === REJECT_REASONS[REJECT_REASONS.length - 1]
  const reason = isOther ? other.trim() : preset

  return (
    <Modal open={item !== null} onClose={onClose} title={item ? `ไม่อนุมัติโพสต์ #${formatRef(item.LD_ID)}` : 'ไม่อนุมัติโพสต์'}>
      {item && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            รายการนี้จะถูกปิด (ขั้นตอนที่ 5 · ยกเลิก) และไม่ขึ้นกระดานข่าวสาธารณะ โดยข้อมูลจะยังคงอยู่ในฐานข้อมูล
            (ไม่ลบออก)
          </p>
          <div className="rounded-xl border bg-muted/40 p-3">
            <p className="font-semibold text-pretty">{item.LD_Name}</p>
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.LD_Note}</p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="reject-reason" className="text-sm font-medium">
              เหตุผลที่ไม่อนุมัติ
            </label>
            <select
              id="reject-reason"
              value={preset}
              onChange={(e) => setPreset(e.target.value)}
              className="rounded-lg border border-input bg-white px-3 py-2.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            >
              {REJECT_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            {isOther && (
              <input
                type="text"
                value={other}
                onChange={(e) => setOther(e.target.value)}
                maxLength={120}
                placeholder="ระบุเหตุผลสั้น ๆ"
                className="mt-1 rounded-lg border border-input bg-white px-3 py-2.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
              />
            )}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center rounded-lg border px-4 py-2.5 text-sm font-semibold text-foreground/80 transition-colors hover:bg-muted"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              disabled={reason.length === 0}
              onClick={() => onConfirm(reason)}
              className={cn(
                'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-colors',
                reason.length === 0 ? 'cursor-not-allowed bg-status-lost/40' : 'bg-status-lost hover:bg-red-700',
              )}
            >
              <XCircle className="size-4" aria-hidden="true" />
              ยืนยันไม่อนุมัติ
            </button>
          </div>
        </div>
      )}
    </Modal>
  )
}

function AdminRow({
  item,
  action,
  highlight,
  onOpen,
}: {
  item: TbLookDetail
  action: React.ReactNode
  highlight?: boolean
  onOpen: () => void
}) {
  const creator = getUser(item.LD_CreateBy)
  return (
    <li
      className={
        highlight
          ? 'flex flex-col gap-4 rounded-xl border border-status-verified/40 bg-card p-4 shadow-sm transition-colors hover:border-status-verified sm:flex-row sm:items-center'
          : 'flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm transition-colors hover:border-brand/40 sm:flex-row sm:items-center'
      }
    >
      <div
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onOpen()
          }
        }}
        className="flex min-w-0 flex-1 cursor-pointer gap-4 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
      >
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
            <span className="inline-flex items-center gap-1 font-medium text-brand">
              <Eye className="size-3.5" aria-hidden="true" />
              ดูรายละเอียด
            </span>
          </div>
        </div>
      </div>
      <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
        {action}
      </div>
    </li>
  )
}

function Empty({ text }: { text: string }) {
  return (
    <p className="rounded-xl border border-dashed bg-card px-4 py-8 text-center text-sm text-muted-foreground">{text}</p>
  )
}
