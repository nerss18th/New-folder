-- ============================================================
-- NCU Lost & Found — Supabase Storage สำหรับรูปสิ่งของ
-- รันใน Supabase Dashboard > SQL Editor (โปรเจกต์เดียวกับ schema.sql)
-- ใช้เก็บ "ไฟล์รูป" แล้วบันทึกเฉพาะ public URL ลงคอลัมน์ TbLookDetail.LD_Photo
-- ============================================================

-- 1) สร้าง bucket ชื่อ lost-items แบบ public (อ่านรูปได้โดยไม่ต้องล็อกอิน)
insert into storage.buckets (id, name, public)
values ('lost-items', 'lost-items', true)
on conflict (id) do update set public = true;

-- 2) เปิดสิทธิ์ให้ฝั่ง client (anon key) อัปโหลดและอ่านรูปได้
--    หมายเหตุ: ระบบนี้ยังไม่มีระบบ login จึงใช้ anon key ในการอัปโหลด
drop policy if exists "lost-items anon read" on storage.objects;
create policy "lost-items anon read"
  on storage.objects for select
  to anon
  using (bucket_id = 'lost-items');

drop policy if exists "lost-items anon insert" on storage.objects;
create policy "lost-items anon insert"
  on storage.objects for insert
  to anon
  with check (bucket_id = 'lost-items');

drop policy if exists "lost-items anon update" on storage.objects;
create policy "lost-items anon update"
  on storage.objects for update
  to anon
  using (bucket_id = 'lost-items');
