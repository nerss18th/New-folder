'use client'

import { Building2, CalendarDays, CheckCircle2, Clock, Info, Link2, ShieldCheck, Sparkles, Tag, User, UserCheck } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  formatRef,
  formatThaiDate,
  getUser,
  groupItems,
  INFO_DESK,
  isCancelled,
  isPendingApproval,
  LOOK_STEPS,
  lookTypeName,
  relatedCandidates,
  USER_TYPES,
  type TbLookDetail,
  type UserTypeId,
} from '@/lib/lost-found'
import { Modal } from './modal'
import { CategoryBadge, StatusBadge } from './status-badge'
import { ItemThumb } from './item-thumb'

export function ItemDetailModal({
  item,
  items,
  onClose,
  onMatch,
  onConfirm,
  viewerRole = 'public',
  onApprove,
  onReject,
}: {
  item: TbLookDetail | null
  items: TbLookDetail[]
  onClose: () => void
  onMatch: (id: number, otherId: number) => void
  onConfirm: (id: number) => void
  onApprove?: (id: number) => void
  onReject?: (item: TbLookDetail) => void
  /**
   * มุมมองผู้ใช้ปัจจุบัน — ปุ่ม "จับคู่จริง" และปุ่มตัดสินใจใช้ได้เฉพาะเจ้าหน้าที่ประชาสัมพันธ์
   */
  viewerRole?: 'public' | 'admin' | 'staff' | 'student'
}) {
  const isAdminOrStaff = viewerRole === 'admin' || viewerRole === 'staff'
  return (
    <Modal open={item !== null} onClose={onClose} title={item?.LD_Name ?? 'รายละเอียดสิ่งของ'}>
      {item && (
        <div className="flex flex-col gap-5">
          <ItemThumb item={item} className="aspect-video w-full rounded-xl" sizes="600px" />

          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge item={item} />
            <CategoryBadge item={item} />
            <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">
              รหัสอ้างอิง <span className="font-mono">#{formatRef(item.LD_ID)}</span>
            </span>
          </div>

          <StepProgress item={item} />

          <p className="leading-relaxed text-pretty text-foreground/80">{item.LD_Note}</p>

          <dl className="grid grid-cols-1 gap-3 rounded-xl bg-muted/60 p-4 text-sm sm:grid-cols-2">
            <DetailRow icon={Tag} label="ประเภท" value={lookTypeName(item.LT_ID)} />
            <DetailRow icon={CalendarDays} label="วันที่แจ้ง" value={formatThaiDate(item.LD_CreateDate, true)} />
            <DetailRow icon={User} label="ผู้แจ้ง" value={userLabel(item.LD_CreateBy, item.LD_CreateType)} />
            {item.LD_CheckBy !== null && (
              <DetailRow
                icon={ShieldCheck}
                label="ตรวจสอบโดย"
                value={`${getUser(item.LD_CheckBy)?.FullName ?? '-'} · ${formatThaiDate(item.LD_CheckDate, true)}`}
              />
            )}
            {item.LD_TakeBy !== null && (
              <DetailRow
                icon={UserCheck}
                label="ผู้รับคืน"
                value={`${userLabel(item.LD_TakeBy, item.LD_TakeType)} · ${formatThaiDate(item.LD_TakeDate, true)}`}
              />
            )}
          </dl>

          <GroupSection item={item} items={items} onMatch={onMatch} onConfirm={onConfirm} canMatch={isAdminOrStaff} />

          {item.LS_ID === 5 ? (
            <p className="rounded-xl border border-status-claimed/30 bg-status-claimed/5 p-4 text-sm text-slate-600">
              {isCancelled(item)
                ? 'รายการนี้ถูกยกเลิกและปิดรายการแล้ว'
                : 'สิ่งของชิ้นนี้ได้ส่งมอบคืนเจ้าของเรียบร้อยแล้ว ขอบคุณทุกคนที่ช่วยกันแจ้งข่าว'}
            </p>
          ) : (
            <section className="rounded-xl border border-brand/15 bg-brand-soft p-4">
              <h3 className="flex items-center gap-2 font-semibold text-brand">
                <Building2 className="size-5" aria-hidden="true" />
                {item.LT_ID === 2 ? 'พบเห็นสิ่งของนี้?' : 'ติดต่อรับคืนได้ที่'}
              </h3>
              <p className="mt-1 text-sm text-foreground/80">
                {item.LT_ID === 2 ? `หากพบสิ่งของนี้ กรุณานำไปส่งที่ ${INFO_DESK}` : INFO_DESK}
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                <Clock className="size-4" aria-hidden="true" />
                จันทร์ - ศุกร์ 08:30 - 16:30 น.
              </p>
            </section>
          )}

          {isAdminOrStaff && isPendingApproval(item) && (
            <section className="flex flex-col gap-3 rounded-xl border border-status-pending/40 bg-status-pending/5 p-4">
              <h3 className="flex items-center gap-2 font-semibold text-orange-700">
                <ShieldCheck className="size-5" aria-hidden="true" />
                การตัดสินใจของเจ้าหน้าที่
              </h3>
              <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => onApprove?.(item.LD_ID)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-status-verified px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-600"
                >
                  <ShieldCheck className="size-4" aria-hidden="true" />
                  อนุญาตให้โพสต์ขึ้นบอร์ด
                </button>
                <button
                  type="button"
                  onClick={() => onReject?.(item)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-status-lost/40 px-4 py-2.5 text-sm font-semibold text-red-700 transition-colors hover:bg-status-lost/10"
                >
                  ไม่อนุมัติ
                </button>
              </div>
            </section>
          )}
        </div>
      )}
    </Modal>
  )
}

function userLabel(id: number | null, type: UserTypeId | null) {
  const user = getUser(id)
  if (!user) return '-'
  return `${user.FullName} (${user.Code})${type ? ` · ${USER_TYPES[type]}` : ''}`
}

function StepProgress({ item }: { item: TbLookDetail }) {
  return (
    <ol aria-label="ขั้นตอนของรายการ" className="grid grid-cols-5 gap-1.5">
      {LOOK_STEPS.map((s) => {
        const done = s.LS_ID < item.LS_ID
        const current = s.LS_ID === item.LS_ID
        return (
          <li key={s.LS_ID} className="flex flex-col gap-1.5" aria-current={current ? 'step' : undefined}>
            <span
              className={cn(
                'h-1.5 rounded-full',
                done ? 'bg-brand' : current ? 'bg-status-pending' : 'bg-muted',
              )}
            />
            <span
              className={cn(
                'text-[11px] leading-tight text-pretty',
                current ? 'font-semibold text-foreground' : 'text-muted-foreground',
              )}
            >
              {s.LS_ID}. {s.LS_Name}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function GroupSection({
  item,
  items,
  onMatch,
  onConfirm,
  canMatch,
}: {
  item: TbLookDetail
  items: TbLookDetail[]
  onMatch: (id: number, otherId: number) => void
  onConfirm: (id: number) => void
  canMatch: boolean
}) {
  if (item.LD_GroupID === null) {
    if (item.LS_ID > 2) return null
    const similar = relatedCandidates(items, item)
    return (
      <div className="flex flex-col gap-3">
        <section className="flex flex-col gap-2 rounded-xl border p-4">
          <h3 className="flex items-center gap-2 font-semibold">
            <Sparkles className="size-5 text-brand" aria-hidden="true" />
            ระบบจับคู่อัตโนมัติ
          </h3>
          <p className="text-sm text-muted-foreground">
            ระบบจะจับคู่ระหว่างรายการ &quot;เก็บของได้&quot; และ &quot;ทำของหาย&quot; ให้อัตโนมัติ
            เฉพาะเมื่อชื่อสิ่งของและสถานที่/รายละเอียดตรงกัน จึงกำหนดเลขกลุ่ม (LD_GroupID) และเลื่อนเป็นขั้นที่ 3
          </p>
        </section>

        {similar.length > 0 && (
          <section className="flex flex-col gap-3 rounded-xl border border-status-pending/40 bg-status-pending/5 p-4">
            <h3 className="flex items-center gap-2 font-semibold text-orange-700">
              <Link2 className="size-5" aria-hidden="true" />
              รายการที่อาจเกี่ยวข้อง
            </h3>
            <p className="text-sm text-foreground/80">
              ชื่อสิ่งของสอดคล้องกันแต่สถานที่ต่างกัน (หรือระบุสถานที่ไม่ได้ชัดเจน) ระบบจึงยังไม่จับคู่อัตโนมัติ
              สถานะของรายการไม่เปลี่ยนแปลง กรุณาตรวจสอบก่อนกดจับคู่จริง
            </p>
            <ul className="flex flex-col gap-2">
              {similar.map((c) => (
                <li
                  key={c.LD_ID}
                  className="flex flex-col gap-2 rounded-lg bg-white p-3 text-sm sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      <span className="font-mono text-xs font-semibold text-brand">#{formatRef(c.LD_ID)}</span>{' '}
                      {c.LD_Name}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{c.LD_Note}</p>
                  </div>
                  {canMatch ? (
                    <button
                      type="button"
                      onClick={() => onMatch(item.LD_ID, c.LD_ID)}
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-hover"
                    >
                      <Link2 className="size-4" aria-hidden="true" />
                      จับคู่จริง
                    </button>
                  ) : (
                    <p className="flex shrink-0 items-start gap-1.5 rounded-lg bg-brand-soft px-3 py-2 text-xs text-brand sm:max-w-56">
                      <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                      กรุณาติดต่อเจ้าหน้าที่ประชาสัมพันธ์เพื่อตรวจสอบและยืนยันการจับคู่
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    )
  }

  const others = groupItems(items, item).filter((i) => i.LD_ID !== item.LD_ID)
  return (
    <section className="flex flex-col gap-3 rounded-xl border p-4">
      <h3 className="flex items-center gap-2 font-semibold">
        <Link2 className="size-5 text-brand" aria-hidden="true" />
        รายการที่จับคู่กัน
        <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
          LD_GroupID {item.LD_GroupID}
        </span>
      </h3>
      <ul className="flex flex-col gap-2">
        {others.map((o) => (
          <li key={o.LD_ID} className="flex items-center gap-3 rounded-lg bg-muted/60 p-2.5 text-sm">
            <span className="font-mono text-xs font-semibold text-brand">#{formatRef(o.LD_ID)}</span>
            <span className="min-w-0 flex-1 truncate">{o.LD_Name}</span>
            <span className="shrink-0 text-xs text-muted-foreground">{lookTypeName(o.LT_ID)}</span>
          </li>
        ))}
      </ul>
      {canMatch && item.LS_ID === 3 && (
        <button
          type="button"
          onClick={() => onConfirm(item.LD_ID)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-status-verified px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-600"
        >
          <CheckCircle2 className="size-4" aria-hidden="true" />
          ยืนยันรับคืน
        </button>
      )}
      {item.LS_ID === 4 && (
        <p className="text-sm text-muted-foreground">
          ยืนยันรับคืนแล้ว กรุณาแสดงบัตรนักศึกษา/บัตรบุคลากรที่ {INFO_DESK} เพื่อรับของ
        </p>
      )}
    </section>
  )
}

function DetailRow({ icon: Icon, label, value }: { icon: typeof Tag; label: string; value: string }) {
  return (
    <div className="flex gap-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
      <div>
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="font-medium">{value}</dd>
      </div>
    </div>
  )
}
