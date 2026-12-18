import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!url || !anonKey) {
  throw new Error('ไม่พบ NEXT_PUBLIC_SUPABASE_URL หรือ NEXT_PUBLIC_SUPABASE_ANON_KEY กรุณาตรวจสอบไฟล์ .env.local')
}

export const supabase = createClient(url, anonKey)

/** bucket สำหรับเก็บรูปสิ่งของของหาย/เก็บของได้ (ต้องสร้างเป็น Public bucket ใน Supabase Storage) */
export const ITEM_PHOTO_BUCKET = 'lost-items'

/**
 * อัปโหลดไฟล์รูปขึ้น Supabase Storage แล้วคืน public URL
 * ใช้เก็บ "ที่อยู่รูป" ลงคอลัมน์ LD_Photo (ไม่เก็บ base64 ลงฐานข้อมูล)
 */
export async function uploadItemPhoto(file: File): Promise<string> {
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase()
  const path = `items/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const { error } = await supabase.storage.from(ITEM_PHOTO_BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type || 'image/jpeg',
  })
  if (error) throw new Error(`อัปโหลดรูปไม่สำเร็จ: ${error.message}`)
  const { data } = supabase.storage.from(ITEM_PHOTO_BUCKET).getPublicUrl(path)
  return data.publicUrl
}
