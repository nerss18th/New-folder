'use client'

import { useState, type FormEvent } from 'react'
import { ArrowLeft, CheckCircle2, ClipboardCheck, HandHelping, PackageSearch, UserCheck } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  CURRENT_USER,
  formatRef,
  lookTypeName,
  USER_TYPES,
  type LookTypeId,
  type TbLookDetail,
} from '@/lib/lost-found'
import type { NewItemInput } from '@/hooks/use-items-store'
import { Modal } from './modal'

const fieldClass =
  'w-full rounded-lg border border-input bg-white px-3 py-2.5 text-sm outline-none transition-shadow placeholder:text-muted-foreground focus:border-brand focus:ring-2 focus:ring-brand/20'

const MAX_NAME = 120
const MAX_NOTE = 600
const MIN_NAME = 2
const MIN_NOTE = 10

export function ReportFormModal({
  open,
  initial,
  onClose,
  onSubmit,
}: {
  open: boolean
  initial?: TbLookDetail | null
  onClose: () => void
  onSubmit: (input: NewItemInput) => void
}) {
  const editing = initial ?? null
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? `แก้ไขรายการ #${formatRef(editing.LD_ID)}` : 'แจ้งของหาย / เก็บของได้'}
    >
      {open && <ReportForm key={editing?.LD_ID ?? 'new'} editing={editing} onClose={onClose} onSubmit={onSubmit} />}
    </Modal>
  )
}

function ReportForm({
  editing,
  onClose,
  onSubmit,
}: {
  editing: TbLookDetail | null
  onClose: () => void
  onSubmit: (input: NewItemInput) => void
}) {
  const [lookType, setLookType] = useState<LookTypeId>(editing?.LT_ID ?? 2)
  const [name, setName] = useState(editing?.LD_Name ?? '')
  const [note, setNote] = useState(editing?.LD_Note ?? '')
  const [errors, setErrors] = useState<{ name?: string; note?: string }>({})
  const [draft, setDraft] = useState<NewItemInput | null>(null)

  // ตรวจสอบฟิลด์สำคัญให้ครบก่อนไปขั้นตอนสรุป
  function handleReview(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const trimmedName = name.trim()
    const trimmedNote = note.trim()
    const next: { name?: string; note?: string } = {}
    if (trimmedName.length < MIN_NAME) next.name = `กรุณากรอกชื่อสิ่งของอย่างน้อย ${MIN_NAME} ตัวอักษร`
    if (trimmedNote.length < MIN_NOTE) {
      next.note = `กรุณากรอกรายละเอียดอย่างน้อย ${MIN_NOTE} ตัวอักษร และระบุสถานที่ที่หาย/พบ`
    }
    setErrors(next)
    if (Object.keys(next).length > 0) return
    setDraft({
      LT_ID: lookType,
      LD_Name: trimmedName.slice(0, MAX_NAME),
      LD_Note: trimmedNote.slice(0, MAX_NOTE),
    })
  }

  if (draft) {
    return (
      <ConfirmSummary draft={draft} editing={editing} onBack={() => setDraft(null)} onConfirm={() => onSubmit(draft)} />
    )
  }

  return (
    <form onSubmit={handleReview} noValidate className="flex flex-col gap-4">
      {editing ? (
        <p className="rounded-lg bg-muted/60 p-3 text-sm text-foreground/80">
          ประเภทการแจ้ง: <strong className="font-semibold">{lookTypeName(editing.LT_ID)}</strong> (แก้ไขไม่ได้)
        </p>
      ) : (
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
      )}

      <Field label="ชื่อสิ่งของ" htmlFor="LD_Name" required error={errors.name}>
        <input
          id="LD_Name"
          name="LD_Name"
          maxLength={MAX_NAME}
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? 'LD_Name_error' : undefined}
          placeholder="เช่น กระเป๋าสตางค์สีดำ"
          className={cn(fieldClass, errors.name && 'border-status-lost focus:border-status-lost focus:ring-status-lost/20')}
        />
      </Field>

      <Field label="รายละเอียด / ลักษณะเด่น / สถานที่" htmlFor="LD_Note" required error={errors.note}>
        <textarea
          id="LD_Note"
          name="LD_Note"
          rows={4}
          maxLength={MAX_NOTE}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          aria-invalid={errors.note ? true : undefined}
          aria-describedby={errors.note ? 'LD_Note_error' : undefined}
          placeholder="สี ยี่ห้อ ตำหนิ สิ่งที่อยู่ภายใน และสถานที่ที่หาย/พบ"
          className={cn(
            fieldClass,
            'resize-none',
            errors.note && 'border-status-lost focus:border-status-lost focus:ring-status-lost/20',
          )}
        />
      </Field>

      <p className="flex items-start gap-2 rounded-lg bg-muted/60 p-3 text-sm text-foreground/80">
        <UserCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
        <span>
          แจ้งในนาม <strong className="font-semibold">{CURRENT_USER.FullName}</strong> ({CURRENT_USER.Code}) ·{' '}
          {USER_TYPES[CURRENT_USER.type]}
        </span>
      </p>

      {!editing && lookType === 1 && (
        <p className="rounded-lg bg-status-pending/10 p-3 text-sm text-orange-800">
          หลังส่งข้อมูล กรุณานำสิ่งของไปฝากที่เคาน์เตอร์ประชาสัมพันธ์ ชั้น 1 อาคารอำนวยการ
        </p>
      )}

      {!editing && lookType === 2 && (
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
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover"
        >
          <ClipboardCheck className="size-4" aria-hidden="true" />
          ตรวจสอบข้อมูล
        </button>
      </div>
    </form>
  )
}

function ConfirmSummary({
  draft,
  editing,
  onBack,
  onConfirm,
}: {
  draft: NewItemInput
  editing: TbLookDetail | null
  onBack: () => void
  onConfirm: () => void
}) {
  return (
    <div className="flex flex-col gap-4">
      <p className="flex items-start gap-2 rounded-lg bg-status-pending/10 p-3 text-sm text-orange-800">
        <ClipboardCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>สรุปข้อมูลก่อนบันทึก กรุณาตรวจสอบความถูกต้องอีกครั้ง แล้วกด &quot;ยืนยันและบันทึก&quot;</span>
      </p>

      <dl className="flex flex-col gap-3 rounded-xl bg-muted/60 p-4 text-sm">
        <SummaryRow label="ประเภทการแจ้ง" value={lookTypeName(draft.LT_ID)} />
        <SummaryRow label="ชื่อสิ่งของ" value={draft.LD_Name} />
        <SummaryRow label="รายละเอียด / สถานที่" value={draft.LD_Note} />
        <SummaryRow
          label="ผู้แจ้ง"
          value={`${CURRENT_USER.FullName} (${CURRENT_USER.Code}) · ${USER_TYPES[CURRENT_USER.type]}`}
        />
      </dl>

      {!editing && draft.LT_ID === 2 && (
        <p className="rounded-lg bg-status-pending/10 p-3 text-sm text-orange-800">
          โพสต์แจ้งของหายจะยังไม่แสดงบนกระดานสาธารณะ จนกว่าเจ้าหน้าที่ประชาสัมพันธ์จะอนุมัติขึ้นบอร์ด
        </p>
      )}

      {editing && (
        <p className="rounded-lg bg-status-pending/10 p-3 text-sm text-orange-800">
          หลังบันทึกการแก้ไข รายการจะยังคงรอการอนุมัติจากเจ้าหน้าที่ประชาสัมพันธ์
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors hover:bg-muted"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          ย้อนกลับไปแก้ไข
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover"
        >
          <CheckCircle2 className="size-4" aria-hidden="true" />
          ยืนยันและบันทึก
        </button>
      </div>
    </div>
  )
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-medium text-pretty whitespace-pre-line">{value}</dd>
    </div>
  )
}

function Field({
  label,
  htmlFor,
  required,
  error,
  children,
}: {
  label: string
  htmlFor: string
  required?: boolean
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
        {required && <span className="text-status-lost"> *</span>}
      </label>
      {children}
      {error && (
        <p id={`${htmlFor}_error`} className="text-xs font-medium text-status-lost">
          {error}
        </p>
      )}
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
