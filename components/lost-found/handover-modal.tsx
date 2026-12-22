'use client'

import { useState, type FormEvent } from 'react'
import { Handshake, Info, AlertCircle } from 'lucide-react'
import {
  findUserByCode,
  formatRef,
  getUser,
  groupItems,
  nowLocalIso,
  USER_TYPES,
  type HandoverInput,
  type TbLookDetail,
  type UserTypeId,
  type ViewerRole,
} from '@/lib/lost-found'
import { Modal } from './modal'

const fieldClass =
  'w-full rounded-lg border border-input bg-white px-3 py-2.5 text-sm outline-none transition-shadow placeholder:text-muted-foreground focus:border-brand focus:ring-2 focus:ring-brand/20'

export function HandoverModal({
  item,
  items,
  onClose,
  onSubmit,
  viewerRole = 'public',
}: {
  item: TbLookDetail | null
  items: TbLookDetail[]
  onClose: () => void
  onSubmit: (id: number, handover: HandoverInput) => void
  viewerRole?: ViewerRole
}) {
  const isAdmin = viewerRole === 'admin'
  return (
    <Modal open={item !== null} onClose={onClose} title="บันทึกการส่งมอบคืน">
      {item && <HandoverForm key={item.LD_ID} item={item} items={items} onClose={onClose} onSubmit={onSubmit} isAdmin={isAdmin} />}
    </Modal>
  )
}

function HandoverForm({
  item,
  items,
  onClose,
  onSubmit,
  isAdmin,
}: {
  item: TbLookDetail
  items: TbLookDetail[]
  onClose: () => void
  onSubmit: (id: number, handover: HandoverInput) => void
  isAdmin: boolean
}) {
  const group = groupItems(items, item)
  const owner = group.find((i) => i.LT_ID === 2)
  const [code, setCode] = useState(owner ? (getUser(owner.LD_CreateBy)?.Code ?? '') : '')
  const [takeType, setTakeType] = useState<UserTypeId>(owner?.LD_CreateType ?? 1)
  const user = findUserByCode(code)

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!user) return
    const data = new FormData(e.currentTarget)
    const takeDate = String(data.get('takeDate') ?? '')
    onSubmit(item.LD_ID, {
      LD_TakeBy: user.ID,
      LD_TakeType: takeType,
      LD_TakeDate: takeDate.length === 16 ? `${takeDate}:00` : takeDate,
    })
  }

  if (!isAdmin) {
    return (
      <div className="flex flex-col gap-4">
        <ul className="flex flex-col gap-1 rounded-lg bg-muted/60 p-3">
          {group.map((g) => (
            <li key={g.LD_ID} className="text-sm">
              <span className="font-mono text-xs font-semibold text-brand">#{formatRef(g.LD_ID)}</span> {g.LD_Name}
            </li>
          ))}
        </ul>
        <div className="rounded-xl border border-status-lost/30 bg-status-lost/5 p-4 text-center">
          <AlertCircle className="size-10 mx-auto text-status-lost" aria-hidden="true" />
          <h3 className="mt-3 font-semibold text-status-lost">ไม่มีสิทธิ์บันทึกการส่งมอบคืน</h3>
          <p className="mt-2 text-sm text-foreground/80">เฉพาะผู้ดูแลระบบ (admin) เท่านั้นที่สามารถยืนยันการส่งมอบสิ่งของคืนเจ้าของได้</p>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <Info className="size-3.5 shrink-0" aria-hidden="true" />
            กรุณาติดต่อเจ้าหน้าที่ประชาสัมพันธ์เพื่อดำเนินการต่อ
          </p>
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors hover:bg-muted"
            >
              ปิด
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <ul className="flex flex-col gap-1 rounded-lg bg-muted/60 p-3">
        {group.map((g) => (
          <li key={g.LD_ID} className="text-sm">
            <span className="font-mono text-xs font-semibold text-brand">#{formatRef(g.LD_ID)}</span> {g.LD_Name}
          </li>
        ))}
      </ul>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-medium">ประเภทผู้รับคืน (LD_TakeType)</legend>
        <div className="flex gap-4">
          {([1, 2] as UserTypeId[]).map((t) => (
            <label key={t} className="inline-flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="takeType"
                checked={takeType === t}
                onChange={() => setTakeType(t)}
                className="size-4 accent-brand"
              />
              {USER_TYPES[t]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="takeCode" className="text-sm font-medium">
          รหัสนักศึกษา / รหัสบุคลากรผู้รับ
          <span className="text-status-lost" aria-hidden="true">
            {' *'}
          </span>
        </label>
        <input
          id="takeCode"
          required
          maxLength={30}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="เช่น 6601234567"
          aria-describedby="takeCode-hint"
          aria-invalid={code.length > 0 && !user}
          className={fieldClass}
        />
        <p id="takeCode-hint" className="text-xs" aria-live="polite">
          {user ? (
            <span className="text-emerald-700">
              {user.FullName} (ID {user.ID})
            </span>
          ) : code ? (
            <span className="text-red-700">ไม่พบรหัสนี้ในระบบผู้ใช้ (TbUser)</span>
          ) : (
            <span className="text-muted-foreground">ระบบจะดึงชื่อจากข้อมูลผู้ใช้อัตโนมัติ</span>
          )}
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="takeDate" className="text-sm font-medium">
          วัน-เวลาที่รับคืน
          <span className="text-status-lost" aria-hidden="true">
            {' *'}
          </span>
        </label>
        <input
          id="takeDate"
          name="takeDate"
          type="datetime-local"
          required
          defaultValue={nowLocalIso().slice(0, 16)}
          className={fieldClass}
        />
      </div>

      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors hover:bg-muted"
        >
          ยกเลิก
        </button>
        <button
          type="submit"
          disabled={!user}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-50"
        >
          <Handshake className="size-4" aria-hidden="true" />
          ยืนยันการส่งมอบ
        </button>
      </div>
    </form>
  )
}
