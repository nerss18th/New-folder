'use client'

import { useCallback, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import type { Profile } from '@/lib/lost-found'

export type SignUpInput = {
  email: string
  password: string
  fullName: string
  studentCode: string
}

export type SignUpResult = {
  /** true = ต้องยืนยันอีเมลก่อน (โปรเจกต์เปิด "Confirm email" อยู่) */
  needsEmailConfirm: boolean
  /** ข้อความ error ที่ต้องแสดงใต้ฟอร์ม (null = ปกติ) */
  error: string | null
}

/**
 * จัดการ Supabase Auth (Email/Password) ฝั่ง client
 * - session / user: ผู้ใช้ที่ล็อกอินอยู่
 * - profile: ข้อมูลจากตาราง public.profiles (full_name, student_code, role)
 * - signIn / signUp / signOut
 *
 * หมายเหตุ: แถวในตาราง profiles ถูกสร้างโดย trigger `handle_new_user` ตอนสมัคร
 * แต่บางโปรเจกต์ trigger อาจไม่ทำงาน เราจึงมี "ตัวสำรอง" ให้ client upsert แถวของตัวเอง
 */
export function useAuth() {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  /**
   * อ่านโปรไฟล์ของผู้ใช้ พร้อมลองซ้ำเผื่อ trigger สร้างแถวไม่ทัน
   * และ log error ให้เห็นชัดเจน (ไม่กลืน error เงียบ ๆ)
   */
  const loadProfile = useCallback(async (userId: string, attempts = 4): Promise<Profile | null> => {
    for (let i = 0; i < attempts; i++) {
      const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
      if (error) {
        console.error('[useAuth] อ่านข้อมูลตาราง profiles ไม่สำเร็จ:', error.message, error)
      }
      if (data) {
        const p = data as Profile
        setProfile(p)
        return p
      }
      // ยังไม่พบแถว: รอสักครู่แล้วลองใหม่ (เปิดโอกาสให้ trigger ทำงานเสร็จ)
      await new Promise((resolve) => setTimeout(resolve, 250 * (i + 1)))
    }
    setProfile(null)
    return null
  }, [])

  /** ตัวสำรอง: สร้างแถวใน profiles ของตัวเองเมื่อ trigger ไม่ทำงาน */
  const insertOwnProfile = useCallback(async (userId: string, input: SignUpInput): Promise<boolean> => {
    const { error } = await supabase.from('profiles').upsert(
      {
        id: userId,
        full_name: input.fullName.trim() || input.email.split('@')[0],
        student_code: input.studentCode.trim() || null,
        role: 'student',
      },
      { onConflict: 'id' },
    )
    if (error) {
      console.error('[useAuth] สำรอง: สร้างแถว profiles ไม่สำเร็จ:', error.message, error)
      return false
    }
    return true
  }, [])

  useEffect(() => {
    let active = true

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return
      setSession(data.session)
      if (data.session?.user) await loadProfile(data.session.user.id)
      if (active) setLoading(false)
    })

    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, next) => {
      if (!active) return
      setSession(next)
      if (next?.user) await loadProfile(next.user.id)
      else setProfile(null)
    })

    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [loadProfile])

  const signIn = useCallback(
    async (email: string, password: string) => {
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      if (error) throw new Error(error.message)

      // อัปเดต state ทันทีไม่รอ event เพื่อให้ header เปลี่ยนเป็นสถานะล็อกอินทันที
      setSession(data.session)
      if (data.user) {
        const loaded = await loadProfile(data.user.id)
        if (!loaded) {
          console.error('[useAuth] signIn: ไม่พบแถวในตาราง profiles ของผู้ใช้', data.user.id)
          throw new Error(
            'เข้าสู่ระบบสำเร็จ แต่ไม่พบข้อมูลโปรไฟล์ในตาราง profiles กรุณารันไฟล์ supabase/auth.sql แล้วลองใหม่',
          )
        }
      }
    },
    [loadProfile],
  )

  const signUp = useCallback(
    async (input: SignUpInput): Promise<SignUpResult> => {
      const email = input.email.trim()
      const { data, error } = await supabase.auth.signUp({
        email,
        password: input.password,
        options: {
          data: {
            full_name: input.fullName.trim(),
            student_code: input.studentCode.trim(),
          },
        },
      })
      if (error) throw new Error(error.message)

      // กรณีโปรเจกต์เปิด "Confirm email": signUp สำเร็จแต่ยังไม่มี session
      if (!data.session || !data.user) {
        return { needsEmailConfirm: true, error: null }
      }

      // ปิด "Confirm email" → มี session ทันที: อัปเดต state เองโดยไม่รอ onAuthStateChange
      setSession(data.session)

      let loaded = await loadProfile(data.user.id)
      if (!loaded) {
        // trigger อาจไม่ทำงาน/ถูกบล็อก: ลองสร้างโปรไฟล์ของตัวเองเป็นตัวสำรอง
        await insertOwnProfile(data.user.id, input)
        loaded = await loadProfile(data.user.id, 2)
      }

      if (!loaded) {
        const message =
          'สมัครสมาชิกและเข้าสู่ระบบสำเร็จ แต่สร้างข้อมูลโปรไฟล์ในตาราง profiles ไม่สำเร็จ กรุณารันไฟล์ supabase/auth.sql (ตาราง profiles + trigger) แล้วลองอีกครั้ง'
        console.error('[useAuth] signUp: ไม่พบแถวในตาราง profiles ของผู้ใช้', data.user.id)
        return { needsEmailConfirm: false, error: message }
      }

      return { needsEmailConfirm: false, error: null }
    },
    [loadProfile, insertOwnProfile],
  )

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setProfile(null)
  }, [])

  return {
    session,
    user: session?.user ?? null,
    profile,
    loading,
    signIn,
    signUp,
    signOut,
  }
}
