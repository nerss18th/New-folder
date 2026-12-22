export type LookTypeId = 1 | 2
export type LookStepId = 1 | 2 | 3 | 4 | 5
export type UserTypeId = 1 | 2
export type CategoryId = 1 | 2 | 3 | 4 | 5 | 6 | 7

export type TbLookType = { LT_ID: LookTypeId; LT_Name: string }
export type TbLookStep = { LS_ID: LookStepId; LS_Name: string }
export type TbLookCategory = { LC_ID: CategoryId; LC_Name: string }
export type TbUser = { ID: number; Code: string; FullName: string }

/** บทบาทผู้ใช้ในระบบ (มาจากตาราง public.profiles) */
export type UserRole = 'student' | 'personnel' | 'admin'

/** บทบาทสำหรับการแสดง UI — รวม 'public' สำหรับผู้ไม่ได้ล็อกอิน */
export type ViewerRole = UserRole | 'public'

/** โปรไฟล์ผู้ใช้ผูกกับ Supabase Auth (auth.users.id) — ตาราง public.profiles */
export type Profile = {
  id: string
  full_name: string
  student_code: string | null
  role: UserRole
  created_at?: string
}

export type TbLookDetail = {
  LD_ID: number
  LT_ID: LookTypeId
  LS_ID: LookStepId
  LD_Name: string
  LD_Note: string
  LD_CreateType: UserTypeId
  /** รหัสผู้แจ้งแบบเดิม (mock) — รายการที่สร้างโดยผู้ใช้จริงจะเป็น null */
  LD_CreateBy: number | null
  /** ผูกผู้สร้างรายการกับ auth.users(id) — คอลัมน์ user_id ใช้ตรวจความเป็นเจ้าของ */
  user_id: string | null
  LD_CreateDate: string
  LD_CheckBy: number | null
  LD_CheckDate: string | null
  LD_TakeType: UserTypeId | null
  LD_TakeBy: number | null
  LD_TakeDate: string | null
  LD_Photo: string | null
  LD_GroupID: number | null
  /** หมวดหมู่สิ่งของ (คอลัมน์ใหม่) — รายการเก่าที่ไม่มีค่าจะถูกจับหมวดเบื้องต้นให้ หรือแสดงเป็น "อื่น ๆ" */
  LD_CatID: CategoryId | null
  /** รหัสแอดมินที่ยืนยัน/ตรวจสอบ (เช่น student_code หรือ STAFF001) */
  VerifiedBy: string | null
  /** เวลาที่ยืนยัน/ตรวจสอบ (ISO timestamp) */
  VerifiedAt: string | null
}

export type HandoverInput = {
  LD_TakeType: UserTypeId
  LD_TakeBy: number
  LD_TakeDate: string
}

export const LOOK_TYPES: TbLookType[] = [
  { LT_ID: 1, LT_Name: 'เก็บของได้' },
  { LT_ID: 2, LT_Name: 'ทำของหาย' },
]

export const LOOK_STEPS: TbLookStep[] = [
  { LS_ID: 1, LS_Name: 'ตามหาของหาย' },
  { LS_ID: 2, LS_Name: 'ติดตามของหาย / แจ้งของหาย' },
  { LS_ID: 3, LS_Name: 'จับคู่ / นัดหมายรับคืน' },
  { LS_ID: 4, LS_Name: 'รอดำเนินการ / ยืนยันรับคืน' },
  { LS_ID: 5, LS_Name: 'ปิดรายการ / ส่งมอบคืน / ยกเลิก' },
]

export const CATEGORIES: TbLookCategory[] = [
  { LC_ID: 1, LC_Name: 'อุปกรณ์อิเล็กทรอนิกส์' },
  { LC_ID: 2, LC_Name: 'เอกสาร / บัตร' },
  { LC_ID: 3, LC_Name: 'กุญแจ / คีย์การ์ด' },
  { LC_ID: 4, LC_Name: 'กระเป๋า / กระเป๋าสตางค์' },
  { LC_ID: 5, LC_Name: 'ของใช้ส่วนตัว / เครื่องประดับ' },
  { LC_ID: 6, LC_Name: 'เสื้อผ้า / รองเท้า' },
  { LC_ID: 7, LC_Name: 'อื่น ๆ' },
]

/** หมวดหมู่เริ่มต้นเมื่อระบุไม่ได้ */
export const DEFAULT_CATEGORY_ID: CategoryId = 7

export function categoryName(id: CategoryId | null | undefined) {
  if (!id) return CATEGORIES[CATEGORIES.length - 1].LC_Name
  return CATEGORIES.find((c) => c.LC_ID === id)?.LC_Name ?? CATEGORIES[CATEGORIES.length - 1].LC_Name
}

/** จับหมวดหมู่เบื้องต้นจากชื่อสิ่งของ (ใช้กับรายการเก่าที่ไม่มีหมวดหมู่) */
export function guessCategory(name: string): CategoryId {
  const n = name.toLowerCase()
  const rules: [CategoryId, string[]][] = [
    [1, ['iphone', 'ipad', 'airpod', 'หูฟัง', 'มือถือ', 'โทรศัพท์', 'คอม', 'โน้ตบุ๊ก', 'notebook', 'laptop', 'แท็บเล็ต', 'การ์ดเสียง', 'ชาร์จ', 'พาวเวอร์แบงก์', 'เมาส์', 'คีย์บอร์ด', 'กล้อง', 'apple', 'samsung', 'หูฟังบลูทูธ']],
    [2, ['บัตร', 'เอกสาร', 'ใบ', 'ปริญญา', 'สมุด', 'พาสปอร์ต', 'บัตรประชาชน', 'บัตรนักศึกษา', 'ใบรับรอง']],
    [3, ['กุญแจ', 'คีย์การ์ด', 'รีโมท', 'keycard', 'remote']],
    [4, ['กระเป๋า', 'เป้', 'สตางค์', 'bag', 'wallet', 'pouch']],
    [5, ['แว่น', 'นาฬิกา', 'เครื่องประดับ', 'แหวน', 'สร้อย', 'กำไล', 'ต่างหู', 'ปากกา', 'ร่ม', 'กระบอกน้ำ', 'ขวดน้ำ']],
    [6, ['เสื้อ', 'กางเกง', 'รองเท้า', 'หมวก', 'ถุงเท้า', 'ผ้าพันคอ', 'เสื้อกันหนาว']],
  ]
  for (const [id, keywords] of rules) {
    if (keywords.some((k) => n.includes(k))) return id
  }
  return DEFAULT_CATEGORY_ID
}

/** หมวดหมู่ที่ใช้แสดงจริง: ใช้ค่าที่บันทึกไว้ ถ้าไม่มีให้จับหมวดเบื้องต้นจากชื่อ */
export function categoryOf(item: TbLookDetail): CategoryId {
  return item.LD_CatID ?? guessCategory(item.LD_Name)
}

export const USER_TYPES: Record<UserTypeId, string> = {
  1: 'นักศึกษา',
  2: 'บุคลากร',
}

export const USERS: TbUser[] = [
  { ID: 1, Code: '6601234567', FullName: 'นักศึกษาตัวอย่าง ม.นอร์ท-เชียงใหม่' },
  { ID: 2, Code: '6502001122', FullName: 'สมชาย ใจดี' },
  { ID: 3, Code: '6601004455', FullName: 'พิมพ์ชนก แสงทอง' },
  { ID: 4, Code: '6403007788', FullName: 'ธนากร วงศ์คำ' },
  { ID: 5, Code: 'STF-1102', FullName: 'บรรณารักษ์ ห้องสมุดกลาง' },
  { ID: 6, Code: '6604009012', FullName: 'กิตติพัฒน์ ศรีสุข' },
  { ID: 7, Code: 'STF-2001', FullName: 'เจ้าหน้าที่ประชาสัมพันธ์' },
  { ID: 8, Code: '6505003344', FullName: 'อรอุมา คำแก้ว' },
]

export const CURRENT_STAFF: TbUser = USERS[6]

/** ป้ายชื่อบทบาทผู้ใช้ (ไทย) */
export function userRoleLabel(role: UserRole) {
  switch (role) {
    case 'student':
      return 'นักศึกษา'
    case 'personnel':
      return 'บุคลากร'
    case 'admin':
      return 'เจ้าหน้าที่ประชาสัมพันธ์'
  }
}

/** แปลงบทบาทผู้ใช้เป็นประเภทผู้สร้าง (LD_CreateType) */
export function createTypeOf(role: UserRole): UserTypeId {
  return role === 'admin' || role === 'personnel' ? 2 : 1
}

export function getUser(id: number | null | undefined) {
  return USERS.find((u) => u.ID === id)
}

export function findUserByCode(code: string) {
  const c = code.trim().toLowerCase()
  return USERS.find((u) => u.Code.toLowerCase() === c)
}

export function lookTypeName(id: LookTypeId) {
  return LOOK_TYPES.find((t) => t.LT_ID === id)?.LT_Name ?? ''
}

export function lookStepName(id: LookStepId) {
  return LOOK_STEPS.find((s) => s.LS_ID === id)?.LS_Name ?? ''
}

export function isCancelled(item: TbLookDetail) {
  return item.LS_ID === 5 && item.LD_TakeBy === null
}

export function stepLabel(item: TbLookDetail) {
  if (item.LS_ID !== 5) return lookStepName(item.LS_ID)
  return isCancelled(item) ? 'ปิดรายการ / ยกเลิก' : 'ปิดรายการ / ส่งมอบคืนแล้ว'
}

export const STEP_META: Record<LookStepId, { className: string; dotClassName: string }> = {
  1: { className: 'bg-status-lost/10 text-red-700 ring-status-lost/30', dotClassName: 'bg-status-lost' },
  2: { className: 'bg-brand/10 text-brand ring-brand/30', dotClassName: 'bg-brand' },
  3: { className: 'bg-status-pending/10 text-orange-700 ring-status-pending/30', dotClassName: 'bg-status-pending' },
  4: { className: 'bg-status-verified/10 text-emerald-700 ring-status-verified/30', dotClassName: 'bg-status-verified' },
  5: { className: 'bg-status-claimed/10 text-slate-600 ring-status-claimed/30', dotClassName: 'bg-status-claimed' },
}

export const INFO_DESK = 'เคาน์เตอร์ประชาสัมพันธ์ ชั้น 1 อาคารอำนวยการ'

const MOCK_ITEMS_RAW: Omit<TbLookDetail, 'user_id'>[] = [
  {
    LD_ID: 1,
    LT_ID: 1,
    LS_ID: 2,
    LD_Name: 'กระเป๋าสตางค์หนังสีน้ำตาล',
    LD_Note: 'กระเป๋าสตางค์หนังแบบพับสองตอน สีน้ำตาล ภายในมีบัตรนักศึกษาและบัตร ATM พบวางไว้บนโต๊ะหน้าห้อง 204 อาคารเรียนรวม',
    LD_CreateType: 1,
    LD_CreateBy: 2,
    LD_CreateDate: '2026-12-10T09:15:00',
    LD_CheckBy: null,
    LD_CheckDate: null,
    LD_TakeType: null,
    LD_TakeBy: null,
    LD_TakeDate: null,
    LD_Photo: '/items/wallet.png',
    LD_GroupID: null,
    LD_CatID: 4,
    VerifiedBy: null,
    VerifiedAt: null,
  },
  {
    LD_ID: 2,
    LT_ID: 2,
    LS_ID: 1,
    LD_Name: 'หูฟัง AirPods Pro (เคสสีขาว)',
    LD_Note: 'ลืมไว้บริเวณโต๊ะริมหน้าต่างในศูนย์อาหาร ช่วงเที่ยง เคสมีรอยขีดข่วนเล็กน้อยด้านหลัง',
    LD_CreateType: 1,
    LD_CreateBy: 3,
    LD_CreateDate: '2026-12-11T12:40:00',
    LD_CheckBy: 7,
    LD_CheckDate: '2026-12-11T13:05:00',
    LD_TakeType: null,
    LD_TakeBy: null,
    LD_TakeDate: null,
    LD_Photo: '/items/airpods.png',
    LD_GroupID: null,
    LD_CatID: 1,
    VerifiedBy: null,
    VerifiedAt: null,
  },
  {
    LD_ID: 3,
    LT_ID: 1,
    LS_ID: 4,
    LD_Name: 'กุญแจรถ Honda พร้อมพวงกุญแจสีฟ้า',
    LD_Note: 'กุญแจรีโมทรถจักรยานยนต์ Honda มีพวงกุญแจสีฟ้าห้อยอยู่ พบตกที่ลานจอดรถโซน B',
    LD_CreateType: 1,
    LD_CreateBy: 4,
    LD_CreateDate: '2026-12-12T08:05:00',
    LD_CheckBy: null,
    LD_CheckDate: null,
    LD_TakeType: null,
    LD_TakeBy: null,
    LD_TakeDate: null,
    LD_Photo: '/items/car-key.png',
    LD_GroupID: 1,
    LD_CatID: 3,
    VerifiedBy: null,
    VerifiedAt: null,
  },
  {
    LD_ID: 4,
    LT_ID: 1,
    LS_ID: 3,
    LD_Name: 'iPad สีเงิน พร้อมเคสสีกรมท่า',
    LD_Note: 'iPad รุ่น Air สีเงิน อยู่ในเคสฝาพับสีกรมท่า พบที่โต๊ะอ่านหนังสือชั้น 2 ห้องสมุด',
    LD_CreateType: 2,
    LD_CreateBy: 5,
    LD_CreateDate: '2026-12-09T15:30:00',
    LD_CheckBy: null,
    LD_CheckDate: null,
    LD_TakeType: null,
    LD_TakeBy: null,
    LD_TakeDate: null,
    LD_Photo: '/items/ipad.png',
    LD_GroupID: 2,
    LD_CatID: 1,
    VerifiedBy: null,
    VerifiedAt: null,
  },
  {
    LD_ID: 5,
    LT_ID: 2,
    LS_ID: 1,
    LD_Name: 'แว่นสายตากรอบดำ',
    LD_Note: 'แว่นสายตากรอบสี่เหลี่ยมสีดำ ใส่อยู่ในกล่องผ้าสีเทา น่าจะลืมไว้ในห้องเรียนรวม 301',
    LD_CreateType: 1,
    LD_CreateBy: 6,
    LD_CreateDate: '2026-12-08T10:20:00',
    LD_CheckBy: null,
    LD_CheckDate: null,
    LD_TakeType: null,
    LD_TakeBy: null,
    LD_TakeDate: null,
    LD_Photo: '/items/glasses.png',
    LD_GroupID: null,
    LD_CatID: 5,
    VerifiedBy: null,
    VerifiedAt: null,
  },
  {
    LD_ID: 6,
    LT_ID: 1,
    LS_ID: 5,
    LD_Name: 'กระบอกน้ำเก็บความเย็นสีเขียว',
    LD_Note: 'กระบอกน้ำสแตนเลสสีเขียว มีสติกเกอร์ติดรอบ พบที่ม้านั่งข้างสนามในโดมกิจกรรม',
    LD_CreateType: 2,
    LD_CreateBy: 7,
    LD_CreateDate: '2026-12-05T16:00:00',
    LD_CheckBy: 7,
    LD_CheckDate: '2026-12-07T11:10:00',
    LD_TakeType: 1,
    LD_TakeBy: 8,
    LD_TakeDate: '2026-12-07T11:10:00',
    LD_Photo: '/items/bottle.png',
    LD_GroupID: null,
    LD_CatID: 7,
    VerifiedBy: 'STAFF001',
    VerifiedAt: '2026-12-07T11:10:00',
  },
  {
    LD_ID: 7,
    LT_ID: 2,
    LS_ID: 4,
    LD_Name: 'กุญแจรถมอเตอร์ไซค์ Honda',
    LD_Note: 'ทำกุญแจรถหายระหว่างเดินจากลานจอดรถไปอาคารเรียนรวม มีพวงกุญแจรูปปลาโลมาสีฟ้า',
    LD_CreateType: 1,
    LD_CreateBy: 8,
    LD_CreateDate: '2026-12-12T07:50:00',
    LD_CheckBy: null,
    LD_CheckDate: null,
    LD_TakeType: null,
    LD_TakeBy: null,
    LD_TakeDate: null,
    LD_Photo: null,
    LD_GroupID: 1,
    LD_CatID: 3,
    VerifiedBy: null,
    VerifiedAt: null,
  },
  {
    LD_ID: 8,
    LT_ID: 2,
    LS_ID: 3,
    LD_Name: 'iPad Air สีเงิน',
    LD_Note: 'ลืม iPad ไว้ที่ห้องสมุดชั้น 2 ตอนบ่าย เคสสีกรมท่า มีสติกเกอร์ชื่อด้านใน',
    LD_CreateType: 1,
    LD_CreateBy: 1,
    LD_CreateDate: '2026-12-09T17:45:00',
    LD_CheckBy: null,
    LD_CheckDate: null,
    LD_TakeType: null,
    LD_TakeBy: null,
    LD_TakeDate: null,
    LD_Photo: null,
    LD_GroupID: 2,
    LD_CatID: 1,
    VerifiedBy: null,
    VerifiedAt: null,
  },
  {
    LD_ID: 9,
    LT_ID: 1,
    LS_ID: 2,
    LD_Name: 'หูฟัง AirPods Pro สีขาว',
    LD_Note: 'เก็บได้ที่โต๊ะริมหน้าต่างในศูนย์อาหาร เป็นหูฟัง AirPods Pro เคสสีขาว มีรอยขีดข่วนด้านหลังเล็กน้อย',
    LD_CreateType: 1,
    LD_CreateBy: 6,
    LD_CreateDate: '2026-12-11T18:20:00',
    LD_CheckBy: null,
    LD_CheckDate: null,
    LD_TakeType: null,
    LD_TakeBy: null,
    LD_TakeDate: null,
    LD_Photo: '/items/airpods.png',
    LD_GroupID: null,
    LD_CatID: 1,
    VerifiedBy: null,
    VerifiedAt: null,
  },
  {
    LD_ID: 10,
    LT_ID: 1,
    LS_ID: 2,
    LD_Name: 'กุญแจรถ Toyota สีดำ',
    LD_Note: 'เก็บกุญแจรถ Toyota พร้อมรีโมทได้ที่ลานจอดรถโซน C ใกล้ป้อมยาม',
    LD_CreateType: 1,
    LD_CreateBy: 6,
    LD_CreateDate: '2026-12-12T09:05:00',
    LD_CheckBy: null,
    LD_CheckDate: null,
    LD_TakeType: null,
    LD_TakeBy: null,
    LD_TakeDate: null,
    LD_Photo: '/items/car-key.png',
    LD_GroupID: null,
    LD_CatID: 3,
    VerifiedBy: null,
    VerifiedAt: null,
  },
  {
    LD_ID: 11,
    LT_ID: 2,
    LS_ID: 1,
    LD_Name: 'กุญแจรถ Toyota สีดำ',
    LD_Note: 'ทำกุญแจรถ Toyota สีดำหาย บริเวณห้องสมุดชั้น 1 พร้อมรีโมท',
    LD_CreateType: 1,
    LD_CreateBy: 3,
    LD_CreateDate: '2026-12-12T10:20:00',
    LD_CheckBy: 7,
    LD_CheckDate: '2026-12-12T11:00:00',
    LD_TakeType: null,
    LD_TakeBy: null,
    LD_TakeDate: null,
    LD_Photo: null,
    LD_GroupID: null,
    LD_CatID: 3,
    VerifiedBy: null,
    VerifiedAt: null,
  },
]

/** ข้อมูลตัวอย่างสำหรับโหมดสาธิต — รายการ mock ไม่ผูกกับผู้ใช้จริง (user_id = null) */
export const MOCK_ITEMS: TbLookDetail[] = MOCK_ITEMS_RAW.map((item) => ({ ...item, user_id: null }))

export function formatRef(id: number) {
  return `NCU-${String(id).padStart(3, '0')}`
}

export function formatThaiDate(value: string | null, withTime = false) {
  if (!value) return '-'
  const d = new Date(value.length === 10 ? `${value}T00:00:00` : value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleString('th-TH', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  })
}

export function nowLocalIso() {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 19)
}

export function groupItems(items: TbLookDetail[], item: TbLookDetail) {
  if (item.LD_GroupID === null) return [item]
  return items.filter((i) => i.LD_GroupID === item.LD_GroupID)
}

/**
 * รายการที่นักศึกษาแจ้ง "ทำของหาย" จะยังไม่ขึ้นกระดานสาธารณะ
 * จนกว่าเจ้าหน้าที่ประชาสัมพันธ์จะกดอนุมัติ (บันทึก LD_CheckBy / LD_CheckDate)
 * ตรวจสอบจากคอลัมน์เดิมทั้งหมด ไม่มีการเพิ่มคอลัมน์หรือเปลี่ยนประเภทข้อมูล
 */
export function isPendingApproval(item: TbLookDetail) {
  return item.LT_ID === 2 && item.LD_CreateType === 1 && item.LS_ID === 1 && item.LD_CheckBy === null
}

export function isVisibleToPublic(item: TbLookDetail) {
  return !isPendingApproval(item)
}

/** รายการที่แจ้งโดยผู้ใช้ปัจจุบัน (ผูกด้วย user_id) — ใช้แสดงส่วน "รายการของฉัน" และปุ่มแก้ไข/ยกเลิก */
export function isOwnItem(item: TbLookDetail, userId: string | null | undefined) {
  return !!userId && item.user_id === userId
}

/** เจ้าของแก้ไข/ยกเลิกรายการเองได้เฉพาะตอนที่ยัง "รออนุมัติขึ้นบอร์ด" เท่านั้น */
export function canOwnerManage(item: TbLookDetail, userId: string | null | undefined) {
  return isOwnItem(item, userId) && isPendingApproval(item)
}

/** เหตุผลสำเร็จรูปในกล่องยืนยัน "ไม่อนุมัติ" ของเจ้าหน้าที่ประชาสัมพันธ์ */
export const REJECT_REASONS: string[] = [
  'ข้อมูลไม่ครบถ้วน',
  'รูปภาพ / รายละเอียดไม่ชัดเจน',
  'กดส่งซ้ำ (มีรายการนี้อยู่แล้ว)',
  'ไม่ใช่รายการของหาย / เก็บของได้',
  'อื่น ๆ',
]

function normalizeName(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9ก-๙]+/g, ' ').trim()
}

function nameBigrams(name: string) {
  const clean = normalizeName(name).replace(/\s+/g, '')
  const grams = new Set<string>()
  for (let i = 0; i < clean.length - 1; i++) grams.add(clean.slice(i, i + 2))
  return grams
}

function latinTokens(name: string): string[] {
  return normalizeName(name).match(/[a-z0-9]{2,}/g) ?? []
}

/** ความคล้ายของชื่อสิ่งของ (0-1): ถ้ามีคำภาษาอังกฤษ/รุ่นตรงกันถือว่าเข้าคู่ทันที ไม่งั้นเทียบ bigram แบบ Dice */
export function nameSimilarity(a: string, b: string) {
  const tokens = latinTokens(b)
  if (latinTokens(a).some((t) => tokens.includes(t))) return 1
  const A = nameBigrams(a)
  const B = nameBigrams(b)
  if (A.size < 2 || B.size < 2) return 0
  let shared = 0
  for (const g of A) if (B.has(g)) shared++
  return (2 * shared) / (A.size + B.size)
}

export const MATCH_THRESHOLD = 0.3

/** กลุ่มสถานที่ที่ถือว่าเป็น "จุดเดียวกัน" (รวมคำพ้อง เช่น ลานจอด = ลานจอดรถ) */
const PLACE_GROUPS: string[][] = [
  ['ลานจอดรถ', 'ลานจอด', 'ที่จอดรถ', 'ลานรถ'],
  ['ห้องสมุด', 'หอสมุด'],
  ['ศูนย์อาหาร', 'โรงอาหาร', 'โรงครัว'],
  ['อาคารเรียนรวม', 'ห้องเรียนรวม', 'อาคารเรียน', 'ห้องเรียน'],
  ['โดมกิจกรรม', 'โดม'],
  ['อาคารอำนวยการ', 'อาคารอำนวย'],
  ['หอพัก'],
  ['สนามกีฬา', 'โรงยิม'],
]

/** คืนดัชนีกลุ่มสถานที่ที่พบในข้อความ (รองรับคำพ้อง) */
export function placesOf(note: string): number[] {
  const found: number[] = []
  PLACE_GROUPS.forEach((group, index) => {
    if (group.some((keyword) => note.includes(keyword))) found.push(index)
  })
  return found
}

/**
 * สถานที่ต้องตรงกันหรือเป็นจุดเดียวกันเท่านั้น
 * ถ้าระบุสถานที่ไม่ได้ทั้งคู่ หรือระบุคนละแห่งกัน ให้คืน false
 */
export function locationsMatch(a: TbLookDetail, b: TbLookDetail): boolean {
  const pa = placesOf(a.LD_Note)
  const pb = placesOf(b.LD_Note)
  if (pa.length === 0 || pb.length === 0) return false
  return pa.some((id) => pb.includes(id))
}

function isMatchable(item: TbLookDetail) {
  return item.LD_GroupID === null && !isPendingApproval(item) && (item.LS_ID === 1 || item.LS_ID === 2)
}

/**
 * ตรวจว่าสองรายการจับคู่อัตโนมัติได้หรือไม่ — ต้องผ่านทุกเงื่อนไข
 * ถ้าไม่ผ่านข้อใด ให้คืน false (ไม่สร้าง LD_GroupID และไม่เปลี่ยน LS_ID เป็น 3)
 */
export function canAutoMatch(a: TbLookDetail, b: TbLookDetail): boolean {
  if (a.LT_ID === b.LT_ID) return false // ต้องคนละประเภท (เก็บของได้ กับ ทำของหาย)
  if (!isMatchable(a) || !isMatchable(b)) return false // ยังไม่มีกลุ่ม และ LS_ID เป็น 1 หรือ 2
  if (nameSimilarity(a.LD_Name, b.LD_Name) < MATCH_THRESHOLD) return false // ชื่อสิ่งของหลักต้องสอดคล้องกัน
  if (!locationsMatch(a, b)) return false // สถานที่ต้องตรงกันหรือเป็นจุดเดียวกันเท่านั้น
  return true
}

/**
 * จับคู่ "เก็บของได้" กับ "ทำของหาย" อัตโนมัติ
 * ผ่านเงื่อนไข canAutoMatch เท่านั้น (คนละประเภท, ยังไม่มีกลุ่ม, LS_ID 1/2, ชื่อสอดคล้อง, สถานที่ตรงกัน)
 * เมื่อเข้าคู่สำเร็จจะกำหนด LD_GroupID ให้ทั้งคู่ และเปลี่ยน LS_ID เป็น 3 (จับคู่ / นัดหมายรับคืน)
 */
export function autoMatchItems(items: TbLookDetail[]): { items: TbLookDetail[]; matches: number } {
  const next = items.map((i) => ({ ...i }))
  const found = next.filter((i) => i.LT_ID === 1 && isMatchable(i))
  const lost = next.filter((i) => i.LT_ID === 2 && isMatchable(i))
  const used = new Set<number>()
  let groupId = next.reduce((max, i) => Math.max(max, i.LD_GroupID ?? 0), 0)
  let matches = 0
  for (const f of found) {
    let best: TbLookDetail | null = null
    let bestScore = MATCH_THRESHOLD
    for (const l of lost) {
      if (used.has(l.LD_ID)) continue
      if (!canAutoMatch(f, l)) continue
      const score = nameSimilarity(f.LD_Name, l.LD_Name)
      if (score >= bestScore) {
        bestScore = score
        best = l
      }
    }
    if (best) {
      groupId += 1
      used.add(f.LD_ID)
      used.add(best.LD_ID)
      f.LD_GroupID = groupId
      f.LS_ID = 3
      best.LD_GroupID = groupId
      best.LS_ID = 3
      matches += 1
    }
  }
  return { items: next, matches }
}

/**
 * รายการคนละประเภทที่ชื่อคล้ายกันแต่สถานที่ต่างกัน (หรือระบุสถานที่ไม่ได้)
 * ไม่ถูกจับคู่อัตโนมัติ ให้เจ้าหน้าที่ประชาสัมพันธ์หรือเจ้าของตรวจสอบเอง
 */
export function relatedCandidates(items: TbLookDetail[], item: TbLookDetail): TbLookDetail[] {
  if (!isMatchable(item)) return []
  return items.filter(
    (i) =>
      i.LD_ID !== item.LD_ID &&
      i.LT_ID !== item.LT_ID &&
      isMatchable(i) &&
      nameSimilarity(item.LD_Name, i.LD_Name) >= MATCH_THRESHOLD &&
      !locationsMatch(item, i),
  )
}
