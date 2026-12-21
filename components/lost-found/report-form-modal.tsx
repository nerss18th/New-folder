'use client'

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  HandHelping,
  ImagePlus,
  Loader2,
  PackageSearch,
  RefreshCw,
  Trash2,
  UserCheck,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  CATEGORIES,
  categoryName,
  DEFAULT_CATEGORY_ID,
  formatRef,
  lookTypeName,
  userRoleLabel,
  type CategoryId,
  type LookTypeId,
  type TbLookDetail,
  type UserRole,
} from '@/lib/lost-found'
import { uploadItemPhoto } from '@/lib/supabase'
import type { NewItemInput } from '@/hooks/use-items-store'
import { Modal } from './modal'

export type Reporter = { fullName: string; code: string | null; role: UserRole }

function reporterLabel(reporter: Reporter) {
  return `${reporter.fullName}${reporter.code ? ` (${reporter.code})` : ''} · ${userRoleLabel(reporter.role)}`
}

const fieldClass =
  'w-full rounded-lg border border-input bg-white px-3 py-2.5 text-sm outline-none transition-shadow placeholder:text-muted-foreground focus:border-brand focus:ring-2 focus:ring-brand/20'

const MAX_NAME = 120
const MAX_NOTE = 600
const MIN_NAME = 2
const MIN_NOTE = 10
const MAX_PHOTO_MB = 4

export function ReportFormModal({
  open,
  initial,
  reporter,
  onClose,
  onSubmit,
}: {
  open: boolean
  initial?: TbLookDetail | null
  reporter: Reporter
  onClose: () => void
  onSubmit: (input: NewItemInput) => void | Promise<void>
}) {
  const editing = initial ?? null
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? `แก้ไขรายการ #${formatRef(editing.LD_ID)}` : 'แจ้งของหาย / เก็บของได้'}
    >
      {open && (
        <ReportForm
          key={editing?.LD_ID ?? 'new'}
          editing={editing}
          reporter={reporter}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      )}
    </Modal>
  )
}

function ReportForm({
  editing,
  reporter,
  onClose,
  onSubmit,
}: {
  editing: TbLookDetail | null
  reporter: Reporter
  onClose: () => void
  onSubmit: (input: NewItemInput) => void | Promise<void>
}) {
  const [lookType, setLookType] = useState<LookTypeId>(editing?.LT_ID ?? 2)
  const [category, setCategory] = useState<CategoryId | ''>(editing?.LD_CatID ?? '')
  const [name, setName] = useState(editing?.LD_Name ?? '')
  const [note, setNote] = useState(editing?.LD_Note ?? '')
  const [errors, setErrors] = useState<{ name?: string; note?: string; category?: string }>({})
  const [draft, setDraft] = useState<NewItemInput | null>(null)

  // รูปภาพ: เก็บไฟล์ที่เลือกไว้ก่อน แล้วอัปโหลดขึ้น Supabase Storage ตอนกดยืนยัน
  const fileRef = useRef<HTMLInputElement>(null)
  const objectUrlRef = useRef<string | null>(null)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(editing?.LD_Photo ?? null)
  const [photoRemoved, setPhotoRemoved] = useState(false)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)

  // คืนหน่วยความจำของ object URL เมื่อปิดฟอร์ม
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    }
  }, [])

  function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setPhotoError('กรุณาเลือกไฟล์รูปภาพเท่านั้น (jpg, png, webp, gif)')
      return
    }
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
      setPhotoError(`ขนาดไฟล์รูปต้องไม่เกิน ${MAX_PHOTO_MB} MB`)
      return
    }
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    objectUrlRef.current = URL.createObjectURL(file)
    setPhotoFile(file)
    setPhotoRemoved(false)
    setPhotoPreview(objectUrlRef.current)
    setPhotoError(null)
  }

  function removePhoto() {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = null
    }
    setPhotoFile(null)
    setPhotoRemoved(true)
    setPhotoPreview(null)
    setPhotoError(null)
  }

  // ตรวจสอบฟิลด์สำคัญให้ครบก่อนไปขั้นตอนสรุป
  function handleReview(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const trimmedName = name.trim()
    const trimmedNote = note.trim()
    const next: { name?: string; note?: string; category?: string } = {}
    if (category === '') next.category = 'กรุณาเลือกหมวดหมู่สิ่งของ'
    if (trimmedName.length < MIN_NAME) next.name = `กรุณากรอกชื่อสิ่งของอย่างน้อย ${MIN_NAME} ตัวอักษร`
    if (trimmedNote.length < MIN_NOTE) {
      next.note = `กรุณากรอกรายละเอียดอย่างน้อย ${MIN_NOTE} ตัวอักษร และระบุสถานที่ที่หาย/พบ`
    }
    setErrors(next)
    if (Object.keys(next).length > 0) return
    setDraft({
      LT_ID: lookType,
      LD_CatID: category || DEFAULT_CATEGORY_ID,
      LD_Name: trimmedName.slice(0, MAX_NAME),
      LD_Note: trimmedNote.slice(0, MAX_NOTE),
    })
  }

  // ยืนยันแล้วบันทึก: อัปโหลดรูป (ถ้ามี) แล้วเก็บเฉพาะ public URL ลงคอลัมน์ LD_Photo
  async function handleConfirm() {
    if (!draft) return
    setUploading(true)
    setPhotoError(null)
    try {
      let photo: string | null = draft.LD_Photo ?? null
      if (photoFile) photo = await uploadItemPhoto(photoFile)
      else if (photoRemoved) photo = null
      await onSubmit({ ...draft, LD_Photo: photo })
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'อัปโหลดรูปไม่สำเร็จ กรุณาลองใหม่')
      setDraft(null)
      setUploading(false)
    }
  }

  if (draft) {
    return (
      <ConfirmSummary
        draft={draft}
        editing={editing}
        reporter={reporter}
        photo={photoPreview}
        uploading={uploading}
        photoError={photoError}
        onBack={() => {
          setPhotoError(null)
          setDraft(null)
        }}
        onConfirm={handleConfirm}
      />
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

      <Field label="หมวดหมู่สิ่งของ" htmlFor="LD_CatID" required error={errors.category}>
        <select
          id="LD_CatID"
          name="LD_CatID"
          value={category}
          onChange={(e) => setCategory(e.target.value === '' ? '' : (Number(e.target.value) as CategoryId))}
          aria-invalid={errors.category ? true : undefined}
          aria-describedby={errors.category ? 'LD_CatID_error' : undefined}
          className={cn(
            fieldClass,
            errors.category && 'border-status-lost focus:border-status-lost focus:ring-status-lost/20',
          )}
        >
          <option value="">-- เลือกหมวดหมู่ --</option>
          {CATEGORIES.map((c) => (
            <option key={c.LC_ID} value={c.LC_ID}>
              {c.LC_Name}
            </option>
          ))}
        </select>
      </Field>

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

      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">รูปภาพสิ่งของ (ไม่บังคับ)</span>
        {photoPreview ? (
          <div className="overflow-hidden rounded-xl border">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoPreview} alt="ตัวอย่างรูปสิ่งของ" className="aspect-video w-full bg-muted object-contain" />
            <div className="flex gap-2 border-t bg-muted/40 p-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border bg-white px-3 py-1.5 text-xs font-medium transition-colors hover:bg-muted"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                เปลี่ยนรูป
              </button>
              <button
                type="button"
                onClick={removePhoto}
                className="inline-flex items-center gap-1.5 rounded-lg border border-status-lost/40 bg-white px-3 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-status-lost/10"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                ลบรูป
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-sm text-muted-foreground transition-colors hover:border-brand hover:bg-brand-soft hover:text-brand"
          >
            <ImagePlus className="size-7" aria-hidden="true" />
            เลือกรูปจากเครื่อง (ไม่เกิน {MAX_PHOTO_MB} MB)
          </button>
        )}
        <input
          ref={fileRef}
          id="LD_Photo"
          type="file"
          accept="image/*"
          onChange={handleFile}
          className="hidden"
        />
        {photoError && <p className="text-xs font-medium text-status-lost">{photoError}</p>}
      </div>

      <p className="flex items-start gap-2 rounded-lg bg-muted/60 p-3 text-sm text-foreground/80">
        <UserCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
        <span>
          แจ้งในนาม <strong className="font-semibold">{reporterLabel(reporter)}</strong>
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
  reporter,
  photo,
  uploading,
  photoError,
  onBack,
  onConfirm,
}: {
  draft: NewItemInput
  editing: TbLookDetail | null
  reporter: Reporter
  photo: string | null
  uploading: boolean
  photoError: string | null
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
        <SummaryRow label="หมวดหมู่สิ่งของ" value={categoryName(draft.LD_CatID)} />
        <SummaryRow label="ชื่อสิ่งของ" value={draft.LD_Name} />
        <SummaryRow label="รายละเอียด / สถานที่" value={draft.LD_Note} />
        <SummaryRow label="ผู้แจ้ง" value={reporterLabel(reporter)} />
        <div className="flex flex-col gap-1.5">
          <dt className="text-xs text-muted-foreground">รูปภาพ</dt>
          <dd>
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photo}
                alt="ตัวอย่างรูปสิ่งของ"
                className="aspect-video w-full rounded-lg border bg-white object-contain"
              />
            ) : (
              <span className="text-muted-foreground">ไม่มีรูปภาพ (ใช้ภาพตัวอย่างของระบบ)</span>
            )}
          </dd>
        </div>
      </dl>

      {photoError && (
        <p className="rounded-lg bg-status-lost/10 p-3 text-sm text-red-700">{photoError}</p>
      )}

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
          disabled={uploading}
          onClick={onBack}
          className="inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-60"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          ย้อนกลับไปแก้ไข
        </button>
        <button
          type="button"
          disabled={uploading}
          onClick={onConfirm}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
        >
          {uploading ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              กำลังบันทึก…
            </>
          ) : (
            <>
              <CheckCircle2 className="size-4" aria-hidden="true" />
              ยืนยันและบันทึก
            </>
          )}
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
