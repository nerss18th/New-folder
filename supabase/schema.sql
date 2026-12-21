-- NCU Lost & Found Bulletin — โครงสร้างฐานข้อมูล Supabase
-- คงชื่อตารางและชื่อคอลัมน์เดิมทั้งหมด (TbLookType, TbLookStep, TbUser, TbLookDetail)
-- เพิ่มตารางอ้างอิงหมวดหมู่สิ่งของ (TbLookCategory) และคอลัมน์ LD_CatID ใน TbLookDetail
-- วิธีใช้: เปิด Supabase Dashboard > SQL Editor > วางไฟล์นี้ทั้งหมด > Run
--          จากนั้นรัน supabase/auth.sql (ระบบล็อกอิน + RLS แยกสิทธิ์) และ supabase/storage.sql (bucket รูป)
-- หมายเหตุ: สคริปต์นี้จะ "ล้างตารางเดิม" ทั้งหมดก่อน แล้วสร้างใหม่ (ข้อมูลเดิมจะหายทั้งหมด)

-- ============================================================
-- 0) ล้างตารางเดิม (ถ้ามี) เพื่อสร้างใหม่ให้ตรงกับสคีมา
-- ============================================================

drop table if exists "TbLookDetail" cascade;
drop table if exists "TbLookCategory" cascade;
drop table if exists "TbUser" cascade;
drop table if exists "TbLookStep" cascade;
drop table if exists "TbLookType" cascade;

-- ============================================================
-- 1) ตารางข้อมูลอ้างอิง
-- ============================================================

create table if not exists "TbLookType" (
  "LT_ID"   smallint primary key,
  "LT_Name" text not null
);

create table if not exists "TbLookStep" (
  "LS_ID"   smallint primary key,
  "LS_Name" text not null
);

create table if not exists "TbLookCategory" (
  "LC_ID"   smallint primary key,
  "LC_Name" text not null
);

create table if not exists "TbUser" (
  "ID"       integer primary key,
  "Code"     text not null,
  "FullName" text not null
);

-- ============================================================
-- 2) ตารางหลักเก็บรายการของหาย / เก็บของได้
-- ============================================================

create table if not exists "TbLookDetail" (
  "LD_ID"         integer primary key,
  "LT_ID"         smallint not null,
  "LS_ID"         smallint not null,
  "LD_Name"       text not null,
  "LD_Note"       text not null,
  "LD_CreateType" smallint not null,
  "LD_CreateBy"   integer,
  "user_id"       uuid references auth.users (id) on delete set null,
  "LD_CreateDate" text not null,
  "LD_CheckBy"    integer,
  "LD_CheckDate"  text,
  "LD_TakeType"   smallint,
  "LD_TakeBy"     integer,
  "LD_TakeDate"   text,
  "LD_Photo"      text,
  "LD_GroupID"    integer,
  "LD_CatID"      smallint
);

-- ============================================================
-- 3) สิทธิ์ระดับตาราง (GRANT) — จำเป็นสำหรับ role anon/authenticated
--    ถ้าไม่ GRANT จะได้ error "permission denied for table ..."
-- ============================================================

grant usage on schema public to anon, authenticated;

grant select on "TbLookType", "TbLookStep", "TbLookCategory", "TbUser" to anon, authenticated;
grant select, insert, update, delete on "TbLookDetail" to anon, authenticated;

-- ============================================================
-- 4) สิทธิ์การเข้าถึงระดับแถว (RLS) — เปิดให้ anon key อ่าน/เขียนได้
--    (เหมาะกับบอร์ดประชาสัมพันธ์สาธารณะ)
-- ============================================================

alter table "TbLookType"     enable row level security;
alter table "TbLookStep"     enable row level security;
alter table "TbLookCategory" enable row level security;
alter table "TbUser"         enable row level security;
alter table "TbLookDetail"   enable row level security;

drop policy if exists "public read TbLookType" on "TbLookType";
create policy "public read TbLookType" on "TbLookType" for select using (true);

drop policy if exists "public read TbLookStep" on "TbLookStep";
create policy "public read TbLookStep" on "TbLookStep" for select using (true);

drop policy if exists "public read TbLookCategory" on "TbLookCategory";
create policy "public read TbLookCategory" on "TbLookCategory" for select using (true);

drop policy if exists "public read TbUser" on "TbUser";
create policy "public read TbUser" on "TbUser" for select using (true);

drop policy if exists "public read TbLookDetail" on "TbLookDetail";
create policy "public read TbLookDetail" on "TbLookDetail" for select using (true);

drop policy if exists "public insert TbLookDetail" on "TbLookDetail";
create policy "public insert TbLookDetail" on "TbLookDetail" for insert with check (true);

drop policy if exists "public update TbLookDetail" on "TbLookDetail";
create policy "public update TbLookDetail" on "TbLookDetail" for update using (true) with check (true);

drop policy if exists "public delete TbLookDetail" on "TbLookDetail";
create policy "public delete TbLookDetail" on "TbLookDetail" for delete using (true);

-- ============================================================
-- 5) ข้อมูลตั้งต้น (seed)
-- ============================================================

insert into "TbLookType" ("LT_ID", "LT_Name") values
  (1, 'เก็บของได้'),
  (2, 'ทำของหาย')
on conflict ("LT_ID") do nothing;

insert into "TbLookStep" ("LS_ID", "LS_Name") values
  (1, 'ตามหาของหาย'),
  (2, 'ติดตามของหาย / แจ้งของหาย'),
  (3, 'จับคู่ / นัดหมายรับคืน'),
  (4, 'รอดำเนินการ / ยืนยันรับคืน'),
  (5, 'ปิดรายการ / ส่งมอบคืน / ยกเลิก')
on conflict ("LS_ID") do nothing;

insert into "TbLookCategory" ("LC_ID", "LC_Name") values
  (1, 'อุปกรณ์อิเล็กทรอนิกส์'),
  (2, 'เอกสาร / บัตร'),
  (3, 'กุญแจ / คีย์การ์ด'),
  (4, 'กระเป๋า / กระเป๋าสตางค์'),
  (5, 'ของใช้ส่วนตัว / เครื่องประดับ'),
  (6, 'เสื้อผ้า / รองเท้า'),
  (7, 'อื่น ๆ')
on conflict ("LC_ID") do nothing;

insert into "TbUser" ("ID", "Code", "FullName") values
  (1, '6601234567', 'นักศึกษาตัวอย่าง ม.นอร์ท-เชียงใหม่'),
  (2, '6502001122', 'สมชาย ใจดี'),
  (3, '6601004455', 'พิมพ์ชนก แสงทอง'),
  (4, '6403007788', 'ธนากร วงศ์คำ'),
  (5, 'STF-1102', 'บรรณารักษ์ ห้องสมุดกลาง'),
  (6, '6604009012', 'กิตติพัฒน์ ศรีสุข'),
  (7, 'STF-2001', 'เจ้าหน้าที่ประชาสัมพันธ์'),
  (8, '6505003344', 'อรอุมา คำแก้ว')
on conflict ("ID") do nothing;

insert into "TbLookDetail" (
  "LD_ID", "LT_ID", "LS_ID", "LD_Name", "LD_Note",
  "LD_CreateType", "LD_CreateBy", "LD_CreateDate",
  "LD_CheckBy", "LD_CheckDate",
  "LD_TakeType", "LD_TakeBy", "LD_TakeDate",
  "LD_Photo", "LD_GroupID", "LD_CatID"
) values
  (1, 1, 2, 'กระเป๋าสตางค์หนังสีน้ำตาล',
   'กระเป๋าสตางค์หนังแบบพับสองตอน สีน้ำตาล ภายในมีบัตรนักศึกษาและบัตร ATM พบวางไว้บนโต๊ะหน้าห้อง 204 อาคารเรียนรวม',
   1, 2, '2026-12-10T09:15:00', null, null, null, null, null, '/items/wallet.png', null, 4),
  (2, 2, 1, 'หูฟัง AirPods Pro (เคสสีขาว)',
   'ลืมไว้บริเวณโต๊ะริมหน้าต่างในศูนย์อาหาร ช่วงเที่ยง เคสมีรอยขีดข่วนเล็กน้อยด้านหลัง',
   1, 3, '2026-12-11T12:40:00', 7, '2026-12-11T13:05:00', null, null, null, '/items/airpods.png', null, 1),
  (3, 1, 4, 'กุญแจรถ Honda พร้อมพวงกุญแจสีฟ้า',
   'กุญแจรีโมทรถจักรยานยนต์ Honda มีพวงกุญแจสีฟ้าห้อยอยู่ พบตกที่ลานจอดรถโซน B',
   1, 4, '2026-12-12T08:05:00', null, null, null, null, null, '/items/car-key.png', 1, 3),
  (4, 1, 3, 'iPad สีเงิน พร้อมเคสสีกรมท่า',
   'iPad รุ่น Air สีเงิน อยู่ในเคสฝาพับสีกรมท่า พบที่โต๊ะอ่านหนังสือชั้น 2 ห้องสมุด',
   2, 5, '2026-12-09T15:30:00', null, null, null, null, null, '/items/ipad.png', 2, 1),
  (5, 2, 1, 'แว่นสายตากรอบดำ',
   'แว่นสายตากรอบสี่เหลี่ยมสีดำ ใส่อยู่ในกล่องผ้าสีเทา น่าจะลืมไว้ในห้องเรียนรวม 301',
   1, 6, '2026-12-08T10:20:00', null, null, null, null, null, '/items/glasses.png', null, 5),
  (6, 1, 5, 'กระบอกน้ำเก็บความเย็นสีเขียว',
   'กระบอกน้ำสแตนเลสสีเขียว มีสติกเกอร์ติดรอบ พบที่ม้านั่งข้างสนามในโดมกิจกรรม',
   2, 7, '2026-12-05T16:00:00', 7, '2026-12-07T11:10:00', 1, 8, '2026-12-07T11:10:00', '/items/bottle.png', null, 7),
  (7, 2, 4, 'กุญแจรถมอเตอร์ไซค์ Honda',
   'ทำกุญแจรถหายระหว่างเดินจากลานจอดรถไปอาคารเรียนรวม มีพวงกุญแจรูปปลาโลมาสีฟ้า',
   1, 8, '2026-12-12T07:50:00', null, null, null, null, null, null, 1, 3),
  (8, 2, 3, 'iPad Air สีเงิน',
   'ลืม iPad ไว้ที่ห้องสมุดชั้น 2 ตอนบ่าย เคสสีกรมท่า มีสติกเกอร์ชื่อด้านใน',
   1, 1, '2026-12-09T17:45:00', null, null, null, null, null, null, 2, 1),
  (9, 1, 2, 'หูฟัง AirPods Pro สีขาว',
   'เก็บได้ที่โต๊ะริมหน้าต่างในศูนย์อาหาร เป็นหูฟัง AirPods Pro เคสสีขาว มีรอยขีดข่วนด้านหลังเล็กน้อย',
   1, 6, '2026-12-11T18:20:00', null, null, null, null, null, '/items/airpods.png', null, 1),
  (10, 1, 2, 'กุญแจรถ Toyota สีดำ',
   'เก็บกุญแจรถ Toyota พร้อมรีโมทได้ที่ลานจอดรถโซน C ใกล้ป้อมยาม',
   1, 6, '2026-12-12T09:05:00', null, null, null, null, null, '/items/car-key.png', null, 3),
  (11, 2, 1, 'กุญแจรถ Toyota สีดำ',
   'ทำกุญแจรถ Toyota สีดำหาย บริเวณห้องสมุดชั้น 1 พร้อมรีโมท',
   1, 3, '2026-12-12T10:20:00', 7, '2026-12-12T11:00:00', null, null, null, null, null, 3)
on conflict ("LD_ID") do nothing;

-- ============================================================
-- 6) แจ้ง PostgREST ให้โหลดโครงสร้างใหม่ทันที
-- ============================================================

notify pgrst, 'reload schema';

