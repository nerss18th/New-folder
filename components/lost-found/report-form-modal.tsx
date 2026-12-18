'use client'

import { useState, type FormEvent } from 'react'
import { PackageSearch, HandHelping, UserCheck } from 'lucide-react'
import { cn } from '@/lib/utils'
import { CURRENT_USER, USER_TYPES, type LookTypeId } from '@/lib/lost-found'
import type { NewItemInput } from '@/hooks/use-items-store'
import { Modal } from './modal'

const fieldClass =
  'w-full rounded-lg border border-input bg-white px-3 py-2.5 text-sm outline-none transition-shadow placeholder:text-muted-foreground focus:border-brand focus:ring-2 focus:ring-brand/20'

export function ReportFormModal({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean
  onClose: () => void
  onSubmit: (input: NewItemInput) => void
}) {
  const [lookType, setLookType] = useState<LookTypeId>(2)

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const get = (k: string) => String(data.get(k) ?? '').trim()
    onSubmit({
      LT_ID: lookType,
      LD_Name: get('LD_Name').slice(0, 120),
      LD_Note: get('LD_Note').slice(0, 600),
    })
    e.currentTarget.reset()
    setLookType(2)
  }

  return (
    <Modal open={open} onClose={onClose} title="แจ้งของหาย / เก็บของได้">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <fieldset>
          <legend className="mb-2 text-sm font-medium">ประเภทการแจ้ง</legend>
          <div role="radiogroup" aria-label="ประเภทการแจ้ง" className="grid grid-cols-2 gap-3">
            <TypeOption
              active={lookType === 2}
              onSelect={() => setLookType(2)}
              icon={PackageSearch}
              title="ทำของหาย"
              hint="เริ่มที่ขั้นตอน 1: ตามหาของหาย"
              tone="lost"
            />
            <TypeOption
              active={lookType === 1}
              onSelect={() => setLookType(1)}
              icon={HandHelping}
              title="เก็บของได้"
              hint="เริ่มที่ขั้นตอน 2: แจ้งของหาย"
              tone="found"
            />
          </div>
        </fieldset>

        <Field label="ชื่อสิ่งของ" htmlFor="LD_Name">
          <input
            id="LD_Name"
            name="LD_Name"
            required
            maxLength={120}
            placeholder="เช่น กระเป๋าสตางค์สีดำ"
            className={fieldClass}
          />
        </Field>

        <Field label="รายละเอียด / ลักษณะเด่น / สถานที่" htmlFor="LD_Note">
          <textarea
            id="LD_Note"
            name="LD_Note"
            required
            rows={4}
            maxLength={600}
            placeholder="สี ยี่ห้อ ตำหนิ สิ่งที่อยู่ภายใน และสถานที่ที่หาย/พบ"
            className={cn(fieldClass, 'resize-none')}
          />
        </Field>

        <p className="flex items-start gap-2 rounded-lg bg-muted/60 p-3 text-sm text-foreground/80">
          <UserCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
          <span>
            แจ้งในนาม <strong className="font-semibold">{CURRENT_USER.FullName}</strong> ({CURRENT_USER.Code}) ·{' '}
            {USER_TYPES[CURRENT_USER.type]}
          </span>
        </p>

        {lookType === 1 && (
          <p className="rounded-lg bg-status-pending/10 p-3 text-sm text-orange-800">
            หลังส่งข้อมูล กรุณานำสิ่งของไปฝากที่เคาน์เตอร์ประชาสัมพันธ์ ชั้น 1 อาคารอำนวยการ
          </p>
        )}

        {lookType === 2 && (
          <p className="rounded-lg bg-status-pending/10 p-3 text-sm text-orange-800">
            โพสต์แจ้งของหายจะยังไม่แสดงบนกระดานสาธารณะ จนกว่าเจ้าหน้าที่ประชาสัมพันธ์จะอนุมัติให้โพสต์ขึ้นบอร์ด
          </p>
        )}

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
            className="rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover"
          >
            บันทึกการแจ้ง
          </button>
        </div>
      </form>
    </Modal>
  )
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {children}
    </div>
  )
}

function TypeOption({
  active,
  onSelect,
  icon: Icon,
  title,
  hint,
  tone,
}: {
  active: boolean
  onSelect: () => void
  icon: typeof PackageSearch
  title: string
  hint: string
  tone: 'lost' | 'found'
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onSelect}
      className={cn(
        'flex flex-col items-start gap-1 rounded-xl border-2 p-3 text-left transition-colors',
        active
          ? tone === 'lost'
            ? 'border-status-lost bg-status-lost/5'
            : 'border-status-verified bg-status-verified/5'
          : 'border-border hover:bg-muted',
      )}
    >
      <Icon
        className={cn('size-5', tone === 'lost' ? 'text-status-lost' : 'text-status-verified')}
        aria-hidden="true"
      />
      <span className="text-sm font-semibold">{title}</span>
      <span className="text-xs text-muted-foreground">{hint}</span>
    </button>
  )
}
