'use client'

import { useEffect, useState } from 'react'
import { AtSign, IdCard, Loader2, Lock, User } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { SignUpInput, SignUpResult } from '@/hooks/use-auth'
import { Modal } from './modal'

export type AuthMode = 'signin' | 'signup'

/** แปลข้อความ error จาก Supabase เป็นภาษาไทย (เท่าที่พบบ่อย) */
function thaiAuthError(message: string) {
  const m = message.toLowerCase()
  if (m.includes('invalid login credentials')) return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง'
  if (m.includes('email not confirmed')) return 'อีเมลนี้ยังไม่ได้รับการยืนยัน กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ'
  if (m.includes('user already registered') || m.includes('already been registered')) return 'อีเมลนี้ถูกใช้งานแล้ว กรุณาเข้าสู่ระบบ'
  if (m.includes('password should be at least')) return 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร'
  if (m.includes('unable to validate email') || m.includes('invalid email')) return 'รูปแบบอีเมลไม่ถูกต้อง'
  if (m.includes('rate limit') || m.includes('too many')) return 'พยายามบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่'
  return message
}

export function AuthModal({
  open,
  onClose,
  onSignIn,
  onSignUp,
}: {
  open: boolean
  onClose: () => void
  onSignIn: (email: string, password: string) => Promise<void>
  onSignUp: (input: SignUpInput) => Promise<SignUpResult>
}) {
  const [mode, setMode] = useState<AuthMode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [studentCode, setStudentCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // รีเซ็ตฟอร์มทุกครั้งที่เปิดใหม่ (คงค่า mode ที่เลือกไว้)
  useEffect(() => {
    if (!open) return
    setEmail('')
    setPassword('')
    setFullName('')
    setStudentCode('')
    setBusy(false)
    setError(null)
    setNotice(null)
  }, [open])

  function switchMode(next: AuthMode) {
    setMode(next)
    setError(null)
    setNotice(null)
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await onSignIn(email, password)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? thaiAuthError(err.message) : 'เข้าสู่ระบบไม่สำเร็จ')
    } finally {
      setBusy(false)
    }
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (password.length < 6) {
      setError('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร')
      return
    }
    setBusy(true)
    try {
      const { needsEmailConfirm, error: profileError } = await onSignUp({ email, password, fullName, studentCode })
      if (profileError) {
        // สมัคร/ล็อกอินสำเร็จแล้ว แต่สร้างโปรไฟล์ไม่ผ่าน — แสดงให้เห็นชัดเจน ไม่ปิด Modal
        setError(profileError)
      } else if (needsEmailConfirm) {
        setNotice('สมัครสมาชิกสำเร็จ · กรุณายืนยันอีเมลที่ส่งไปยังกล่องจดหมายของคุณก่อนเข้าสู่ระบบ')
      } else {
        // สมัครสำเร็จ + มี session → ปิด Modal แล้วเปลี่ยนเป็นสถานะล็อกอินทันที
        onClose()
      }
    } catch (err) {
      setError(err instanceof Error ? thaiAuthError(err.message) : 'สมัครสมาชิกไม่สำเร็จ')
    } finally {
      setBusy(false)
    }
  }

  const isSignin = mode === 'signin'

  return (
    <Modal open={open} onClose={onClose} title={isSignin ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก'}>
      <div className="flex flex-col gap-4">
        <div role="tablist" aria-label="เลือกโหมด" className="flex rounded-lg bg-muted p-1">
          <ModeTab active={isSignin} onClick={() => switchMode('signin')}>
            เข้าสู่ระบบ
          </ModeTab>
          <ModeTab active={!isSignin} onClick={() => switchMode('signup')}>
            สมัครสมาชิก
          </ModeTab>
        </div>

        <p className="text-sm text-muted-foreground">
          ใช้บัญชีอีเมลของระบบ NCU Lost & Found (ไม่ใช้ SSO มหาวิทยาลัย) เพื่อแจ้งของหาย/เก็บของได้
          {!isSignin && ' · บัญชีใหม่จะถูกกำหนดบทบาทเป็น "นักศึกษา" อัตโนมัติ'}
        </p>

        {error && (
          <p role="alert" className="rounded-lg border border-status-lost/30 bg-status-lost/5 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="rounded-lg border border-status-verified/30 bg-status-verified/5 px-3 py-2 text-sm text-emerald-700">
            {notice}
          </p>
        )}

        <form onSubmit={isSignin ? handleSignIn : handleSignUp} className="flex flex-col gap-3">
          {!isSignin && (
            <>
              <Field id="fullName" label="ชื่อ - นามสกุล" icon={User}>
                <input
                  id="fullName"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="เช่น สมชาย ใจดี"
                  className={inputClass}
                />
              </Field>
              <Field id="studentCode" label="รหัสนักศึกษา" icon={IdCard}>
                <input
                  id="studentCode"
                  required
                  value={studentCode}
                  onChange={(e) => setStudentCode(e.target.value)}
                  placeholder="เช่น 6601234567"
                  className={inputClass}
                />
              </Field>
            </>
          )}

          <Field id="email" label="อีเมล" icon={AtSign}>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={inputClass}
            />
          </Field>

          <Field id="password" label="รหัสผ่าน" icon={Lock}>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              autoComplete={isSignin ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="อย่างน้อย 6 ตัวอักษร"
              className={inputClass}
            />
          </Field>

          <button
            type="submit"
            disabled={busy}
            className="mt-1 inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {isSignin ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก'}
          </button>
        </form>

        <p className="text-center text-xs text-muted-foreground">
          {isSignin ? 'ยังไม่มีบัญชี?' : 'มีบัญชีอยู่แล้ว?'}{' '}
          <button
            type="button"
            onClick={() => switchMode(isSignin ? 'signup' : 'signin')}
            className="font-semibold text-brand hover:underline"
          >
            {isSignin ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ'}
          </button>
        </p>
      </div>
    </Modal>
  )
}

const inputClass =
  'w-full rounded-lg border border-input bg-white py-2.5 pr-3 pl-9 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20'

function Field({
  id,
  label,
  icon: Icon,
  children,
}: {
  id: string
  label: string
  icon: typeof User
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <Icon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        {children}
      </div>
    </div>
  )
}

function ModeTab({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        'flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors',
        active ? 'bg-white text-brand shadow-sm' : 'text-muted-foreground hover:text-foreground',
      )}
    >
      {children}
    </button>
  )
}
