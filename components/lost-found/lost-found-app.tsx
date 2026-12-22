'use client'

import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, Loader2, MapPin, RotateCw } from 'lucide-react'
import { useItemsStore, type NewItemInput } from '@/hooks/use-items-store'
import { useAuth } from '@/hooks/use-auth'
import { formatRef, getUser, INFO_DESK, isPendingApproval, type HandoverInput, type TbLookDetail, type UserRole } from '@/lib/lost-found'
import { HandoverModal } from './handover-modal'
import { AppHeader, type Role, type Viewer } from './app-header'
import { AuthModal } from './auth-modal'
import { PublicView } from './public-view'
import { AdminView } from './admin-view'
import { ReportFormModal, type Reporter } from './report-form-modal'
import { Toast, type ToastMessage } from './toast'

export function LostFoundApp() {
  const { profile, loading: authLoading, signIn, signUp, signOut } = useAuth()
  const isAdmin = profile?.role === 'admin'

  const {
    items,
    loading,
    error,
    addItem,
    editItem,
    cancelOwnItem,
    approveItem,
    matchItems,
    confirmReturn,
    recordHandover,
    cancelItem,
    resetItems,
    reload,
  } = useItemsStore(isAdmin)

  const [role, setRole] = useState<Role>(isAdmin ? 'admin' : 'public')
  const [authOpen, setAuthOpen] = useState(false)
  const [handoverItem, setHandoverItem] = useState<TbLookDetail | null>(null)
  const [reportOpen, setReportOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<TbLookDetail | null>(null)
  const [toast, setToast] = useState<ToastMessage | null>(null)

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    setToast({ id: Date.now(), text, tone })
  }, [])
  const dismissToast = useCallback(() => setToast(null), [])

  // ผู้ใช้ที่ไม่ใช่แอดมินต้องอยู่มุมมองกระดานข่าวเสมอ
  useEffect(() => {
    if (!isAdmin && role !== 'public') setRole('public')
  }, [isAdmin, role])

  // แอดมินเข้าสู่ระบบ → เริ่มที่มุมมองจุดประชาสัมพันธ์ (admin) ทันที
  // หลังจากนั้นสลับมุมมองกระดานข่าว/จุดประชาสัมพันธ์ได้จากแท็บด้านบนตามปกติ
  useEffect(() => {
    if (isAdmin) setRole('admin')
  }, [isAdmin])

  const viewer: Viewer | null = profile ? { fullName: profile.full_name, role: profile.role } : null
  const reporter: Reporter = profile
    ? { fullName: profile.full_name, code: profile.student_code, role: profile.role }
    : { fullName: '', code: null, role: 'student' }

  const readyCount = items.filter((i) => i.LS_ID === 4).length
  const pendingApprovalCount = items.filter(isPendingApproval).length

  // เปิดฟอร์มแจ้งของหาย/เก็บของได้ — ต้องเข้าสู่ระบบก่อน
  function openReport() {
    if (!profile) {
      notify('กรุณาเข้าสู่ระบบก่อนแจ้งของหาย / เก็บของได้', 'info')
      setAuthOpen(true)
      return
    }
    setEditingItem(null)
    setReportOpen(true)
  }

  async function handleLogout() {
    await signOut()
    setRole('public')
    notify('ออกจากระบบแล้ว', 'info')
  }

  // เฉพาะแอดมินเท่านั้นที่จัดการเคสในจุดประชาสัมพันธ์ได้
  function guardAdmin(): boolean {
    if (isAdmin) return true
    notify('เฉพาะผู้ดูแลระบบ (admin) เท่านั้นที่ดำเนินการส่วนนี้ได้', 'info')
    return false
  }

  async function handleSubmit(input: NewItemInput) {
    if (!profile) {
      setAuthOpen(true)
      return
    }
    if (editingItem) {
      const id = editingItem.LD_ID
      await editItem(id, input)
      setEditingItem(null)
      setReportOpen(false)
      notify(`แก้ไขรายการ #${formatRef(id)} เรียบร้อย · รอเจ้าหน้าที่ประชาสัมพันธ์ตรวจสอบ`, 'info')
      return
    }
    const item = await addItem(input, { userId: profile.id, role: profile.role })
    setReportOpen(false)
    if (item.LT_ID === 2) {
      notify(
        `แจ้งตามหาของหาย #${formatRef(item.LD_ID)} เรียบร้อย · รอเจ้าหน้าที่ประชาสัมพันธ์อนุมัติขึ้นบอร์ด`,
        'info',
      )
    } else if (item.LD_GroupID !== null) {
      notify(`แจ้งเก็บของได้ #${formatRef(item.LD_ID)} เรียบร้อย · จับคู่กับรายการของหายอัตโนมัติแล้ว (กลุ่ม ${item.LD_GroupID})`)
    } else {
      notify(`แจ้งเก็บของได้ #${formatRef(item.LD_ID)} ขึ้นกระดานข่าวเรียบร้อย กรุณานำสิ่งของไปฝากที่จุดประชาสัมพันธ์`)
    }
  }

  async function handleApprove(id: number) {
    if (!guardAdmin()) return
    const matches = await approveItem(id)
    notify(
      matches > 0
        ? `อนุญาตให้โพสต์ #${formatRef(id)} ขึ้นบอร์ดแล้ว · จับคู่อัตโนมัติ ${matches} คู่`
        : `อนุญาตให้โพสต์ #${formatRef(id)} ขึ้นบอร์ดเรียบร้อยแล้ว`,
    )
  }

  async function handleReject(id: number, reason: string) {
    if (!guardAdmin()) return
    const verifiedBy = profile?.student_code ?? 'STAFF001'
    await cancelItem(id, verifiedBy)
    notify(`ไม่อนุมัติโพสต์ #${formatRef(id)} · เหตุผล: ${reason}`, 'info')
  }

  function handleEdit(item: TbLookDetail) {
    setEditingItem(item)
    setReportOpen(true)
  }

  async function handleCancelOwn(id: number) {
    await cancelOwnItem(id)
    notify(`ยกเลิกรายการ #${formatRef(id)} แล้ว`, 'info')
  }

  async function handleMatch(id: number, otherId: number) {
    if (!guardAdmin()) return
    const groupId = await matchItems(id, otherId)
    notify(`จับคู่ #${formatRef(id)} กับ #${formatRef(otherId)} แล้ว (กลุ่ม ${groupId}) · นัดหมายรับคืน`)
  }

  async function handleConfirm(id: number) {
    if (!guardAdmin()) return
    await confirmReturn(id)
    notify(`ยืนยันรับคืน #${formatRef(id)} แล้ว กรุณาติดต่อรับของที่จุดประชาสัมพันธ์`)
  }

  async function handleHandover(id: number, handover: HandoverInput) {
    if (!guardAdmin()) return
    const verifiedBy = profile?.student_code ?? 'STAFF001'
    await recordHandover(id, handover, verifiedBy)
    setHandoverItem(null)
    notify(`บันทึกการส่งมอบ #${formatRef(id)} คืนให้ ${getUser(handover.LD_TakeBy)?.FullName ?? ''} เรียบร้อย`)
  }

  async function handleCancel(id: number) {
    if (!guardAdmin()) return
    const verifiedBy = profile?.student_code ?? 'STAFF001'
    await cancelItem(id, verifiedBy)
    notify(`ยกเลิกและปิดรายการ #${formatRef(id)} แล้ว`, 'info')
  }

  async function handleReset() {
    if (!guardAdmin()) return
    if (!window.confirm('ต้องการรีเซ็ตข้อมูลกลับเป็นข้อมูลตัวอย่างใช่หรือไม่?')) return
    try {
      await resetItems()
      notify('รีเซ็ตข้อมูลตัวอย่างเรียบร้อยแล้ว', 'info')
    } catch (e) {
      notify(e instanceof Error ? e.message : 'รีเซ็ตข้อมูลไม่สำเร็จ', 'info')
    }
  }

  const initializing = authLoading || loading

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader
        role={role}
        onRoleChange={setRole}
        viewer={viewer}
        pendingCount={pendingApprovalCount + readyCount}
        onLogin={() => setAuthOpen(true)}
        onLogout={handleLogout}
        onReset={handleReset}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">
        {initializing ? (
          <div className="flex flex-col items-center justify-center gap-3 py-24 text-muted-foreground">
            <Loader2 className="size-7 animate-spin text-brand" aria-hidden="true" />
            <p>กำลังโหลดข้อมูลจาก Supabase…</p>
          </div>
        ) : error ? (
          <div className="mx-auto flex max-w-lg flex-col items-center gap-3 rounded-xl border border-status-lost/30 bg-status-lost/5 p-6 text-center">
            <AlertTriangle className="size-7 text-status-lost" aria-hidden="true" />
            <p className="font-semibold text-red-700">เชื่อมต่อฐานข้อมูลไม่สำเร็จ</p>
            <p className="text-sm text-foreground/70">{error}</p>
            <p className="text-sm text-muted-foreground">
              กรุณารันไฟล์ <span className="font-mono">supabase/schema.sql</span> และ{' '}
              <span className="font-mono">supabase/auth.sql</span> ใน Supabase SQL Editor ก่อน
            </p>
            <button
              type="button"
              onClick={() => void reload()}
              className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand/90"
            >
              <RotateCw className="size-4" aria-hidden="true" />
              ลองใหม่
            </button>
          </div>
        ) : isAdmin && role === 'admin' ? (
          <AdminView
            items={items}
            onApprove={handleApprove}
            onReject={handleReject}
            onStartHandover={setHandoverItem}
            onCancel={handleCancel}
            onMatch={handleMatch}
            onConfirm={handleConfirm}
          />
        ) : (
          <PublicView
            items={items}
            currentUserId={profile?.id ?? null}
            viewerRole={profile?.role ?? 'public'}
            onReport={openReport}
            onMatch={handleMatch}
            onConfirm={handleConfirm}
            onEdit={handleEdit}
            onCancelOwn={handleCancelOwn}
          />
        )}
      </main>

      <footer className="border-t bg-card">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-5 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p className="inline-flex items-center gap-1.5">
            <MapPin className="size-4 text-brand" aria-hidden="true" />
            จุดรับ-ส่งสิ่งของ: {INFO_DESK}
          </p>
          <p>เปิดทำการ จันทร์ - ศุกร์ 08:30 - 16:30 น.</p>
        </div>
      </footer>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} onSignIn={signIn} onSignUp={signUp} />
      {profile && (
        <ReportFormModal
          open={reportOpen}
          initial={editingItem}
          reporter={reporter}
          onClose={() => {
            setReportOpen(false)
            setEditingItem(null)
          }}
          onSubmit={handleSubmit}
        />
      )}
      <HandoverModal
        item={handoverItem}
        items={items}
        onClose={() => setHandoverItem(null)}
        onSubmit={handleHandover}
        viewerRole={profile?.role ?? 'public'}
      />
      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  )
}
