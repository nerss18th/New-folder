-- ============================================================
-- NCU Lost & Found Bulletin — ระบบล็อกอิน (Supabase Auth) + สิทธิ์การเข้าถึง
-- รันต่อจาก schema.sql (และ storage.sql) ใน Supabase Dashboard > SQL Editor
-- หมายเหตุ: ใช้ Supabase Auth แบบ Email/Password ของตัวเอง (ไม่พึ่ง SSO มหาวิทยาลัย)
-- ============================================================

-- ------------------------------------------------------------
-- 1) ตาราง profiles — ข้อมูลผู้ใช้เพิ่มเติม (ชื่อ, รหัส, บทบาท)
-- ------------------------------------------------------------
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  full_name    text not null default '',
  student_code text,
  role         text not null default 'student' check (role in ('student', 'personnel', 'admin')),
  created_at   timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 2) ฟังก์ชันช่วยตรวจสิทธิ์เจ้าหน้าที่
--    ใช้ security definer เพื่อกัน RLS recursion ตอนเช็คใน policy ของ profiles/items
-- ------------------------------------------------------------
create or replace function public.is_staff(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p where p.id = uid and p.role = 'staff'
  );
$$;

-- ------------------------------------------------------------
-- 3) Trigger สร้างโปรไฟล์อัตโนมัติเมื่อสมัครสมาชิก
--    อ่านค่า full_name / student_code จาก raw_user_meta_data ที่ส่งมาตอน signUp
--    และกำหนด role = 'student' ให้อัตโนมัติ (เจ้าหน้าที่ต้องให้แอดมินอัปเดต role = 'personnel' ภายหลัง)
-- ------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, student_code, role)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1)),
    nullif(new.raw_user_meta_data ->> 'student_code', ''),
    'student'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------
-- 4) คอลัมน์เชื่อมผู้สร้างรายการ + ผ่อนเงื่อนไขเดิมให้รองรับผู้ใช้จริง
--    "user_id" อ้างอิง auth.users(id) — ใช้ตรวจความเป็นเจ้าของรายการ
--    (ถ้าตารางมีคอลัมน์นี้อยู่แล้ว คำสั่ง add column จะถูกข้ามไป)
-- ------------------------------------------------------------
alter table "TbLookDetail" add column if not exists "user_id" uuid references auth.users (id) on delete set null;
alter table "TbLookDetail" alter column "LD_CreateBy" drop not null;
create index if not exists "TbLookDetail_user_id_idx" on "TbLookDetail" ("user_id");

-- ------------------------------------------------------------
-- 5) สิทธิ์ตาราง profiles + RLS
-- ------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select on public.profiles to anon, authenticated;
-- ให้ผู้ใช้ที่ล็อกอิน "สร้าง/แก้ไขแถวโปรไฟล์ของตัวเอง" ได้
-- (ใช้เป็นตัวสำรองกรณี trigger handle_new_user ไม่ทำงาน — client จะ upsert แถวตัวเอง)
grant insert, update on public.profiles to authenticated;

alter table public.profiles enable row level security;

-- อ่านโปรไฟล์ได้ทุกคน (ใช้แสดงชื่อผู้แจ้งบนบอร์ดสาธารณะ)
drop policy if exists "profiles readable by all" on public.profiles;
create policy "profiles readable by all" on public.profiles for select using (true);

-- สร้างโปรไฟล์ได้เฉพาะแถวของตัวเอง (id ต้องตรงกับ auth.uid())
drop policy if exists "profiles insert own" on public.profiles;
create policy "profiles insert own" on public.profiles for insert to authenticated
  with check (auth.uid() = id);

-- แก้ไขได้เฉพาะโปรไฟล์ของตัวเอง
drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

-- ------------------------------------------------------------
-- 6) RLS ของตารางรายการของหาย/เก็บของได้ — แยกสิทธิ์นักศึกษา / เจ้าหน้าที่
-- ------------------------------------------------------------
alter table "TbLookDetail" enable row level security;

-- อ่านได้ทุกคน (บอร์ดสาธารณะ ยังคงดูได้โดยไม่ต้องล็อกอิน)
drop policy if exists "public read TbLookDetail" on "TbLookDetail";
create policy "public read TbLookDetail" on "TbLookDetail" for select using (true);

-- ยกเลิกสิทธิ์เขียนแบบเปิดกว้างเดิม (จาก schema.sql) แล้วใช้สิทธิ์ตามบทบาทแทน
drop policy if exists "public insert TbLookDetail" on "TbLookDetail";
drop policy if exists "public update TbLookDetail" on "TbLookDetail";
drop policy if exists "public delete TbLookDetail" on "TbLookDetail";

-- นักศึกษา (ผู้สร้างรายการ): เพิ่ม / แก้ไข / ยกเลิกรายการของตัวเองเท่านั้น
drop policy if exists "owner insert own item" on "TbLookDetail";
create policy "owner insert own item" on "TbLookDetail" for insert to authenticated
  with check ("user_id" = auth.uid());

drop policy if exists "owner update own item" on "TbLookDetail";
create policy "owner update own item" on "TbLookDetail" for update to authenticated
  using ("user_id" = auth.uid()) with check ("user_id" = auth.uid());

drop policy if exists "owner delete own item" on "TbLookDetail";
create policy "owner delete own item" on "TbLookDetail" for delete to authenticated
  using ("user_id" = auth.uid());

-- เจ้าหน้าที่ประชาสัมพันธ์: จัดการได้ทั้งหมด (อนุมัติ / ไม่อนุมัติ / จับคู่จริง / ส่งมอบคืน)
-- หมายเหตุ: ในระบบจริงควรจำกัดการเปลี่ยนสถานะ (LS_ID) ผ่าน RPC เพื่อไม่ให้ผู้ใช้แก้สถานะเอง
drop policy if exists "staff manage items" on "TbLookDetail";
create policy "staff manage items" on "TbLookDetail" for all to authenticated
  using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));

notify pgrst, 'reload schema';
