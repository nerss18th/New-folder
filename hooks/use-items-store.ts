'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import {
  autoMatchItems,
  createTypeOf,
  CURRENT_STAFF,
  MOCK_ITEMS,
  nowLocalIso,
  type CategoryId,
  type HandoverInput,
  type LookStepId,
  type LookTypeId,
  type TbLookDetail,
  type UserRole,
} from '@/lib/lost-found'

const TABLE = 'TbLookDetail'

export type NewItemInput = {
  LT_ID: LookTypeId
  LD_Name: string
  LD_Note: string
  LD_CatID: CategoryId
  LD_Photo?: string | null
}

/** เติมคอลัมน์ใหม่ให้ปลอดภัย: รายการเก่าที่ไม่มี LD_CatID / user_id จะถูกตั้งเป็น null */
function normalizeRow(row: TbLookDetail): TbLookDetail {
  return { ...row, LD_CatID: row.LD_CatID ?? null, user_id: row.user_id ?? null }
}

/** คืนเฉพาะแถวที่ข้อมูลเปลี่ยนไปจริง (เทียบกับชุดเดิม) เพื่อเขียนกลับฐานข้อมูลแบบไม่ซ้ำซ้อน */
function changedRows(base: TbLookDetail[], next: TbLookDetail[]): TbLookDetail[] {
  const map = new Map(base.map((i) => [i.LD_ID, i]))
  return next.filter((n) => {
    const o = map.get(n.LD_ID)
    return !o || JSON.stringify(o) !== JSON.stringify(n)
  })
}

async function upsertRows(rows: TbLookDetail[]) {
  if (rows.length === 0) return
  const { error } = await supabase.from(TABLE).upsert(rows, { onConflict: 'LD_ID' })
  if (error) throw new Error(error.message)
}

/**
 * @param canAutoMatchWrite อนุญาตให้เขียนผลการจับคู่อัตโนมัติกลับฐานข้อมูลหรือไม่
 *   ต้องเป็นเจ้าหน้าที่ประชาสัมพันธ์เท่านั้น (ตรงกับ RLS policy "staff manage items")
 *   ผู้ใช้ทั่วไป/นักศึกษาจะโหลดข้อมูลได้อย่างเดียว
 */
export function useItemsStore(canAutoMatchWrite = false) {
  const [items, setItems] = useState<TbLookDetail[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const itemsRef = useRef<TbLookDetail[]>([])
  itemsRef.current = items
  const canWriteRef = useRef(canAutoMatchWrite)
  canWriteRef.current = canAutoMatchWrite

  // โหลดข้อมูลจาก Supabase แล้วจับคู่อัตโนมัติทันที
  const load = useCallback(async () => {
    setLoading(true)
    const { data, error: loadError } = await supabase
      .from(TABLE)
      .select('*')
      .order('LD_ID', { ascending: true })

    if (loadError) {
      setError(loadError.message)
      setLoading(false)
      return
    }

    const list = ((data ?? []) as TbLookDetail[]).map(normalizeRow)
    const { items: matched } = autoMatchItems(list)
    if (canWriteRef.current) {
      try {
        await upsertRows(changedRows(list, matched))
      } catch (e) {
        setError(e instanceof Error ? e.message : 'บันทึกผลการจับคู่อัตโนมัติไม่สำเร็จ')
      }
    }
    setItems(matched)
    if (!loadError) setError(null)
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  // แก้ไขข้อมูลในเครื่อง แล้วเขียนเฉพาะแถวที่เปลี่ยนกลับขึ้น Supabase
  // เจ้าหน้าที่เท่านั้นที่รัน "จับคู่อัตโนมัติ" ทั้งชุดและเขียนกลับได้ (ตรงกับ RLS)
  // ผู้ใช้ทั่วไป/นักศึกษาเขียนได้เฉพาะแถวของตัวเอง จึงไม่รัน auto-match เพื่อไม่ให้เขียนทับแถวของผู้อื่น
  const apply = useCallback(async (mutate: (list: TbLookDetail[]) => TbLookDetail[]) => {
    const base = itemsRef.current
    if (!canWriteRef.current) {
      const next = mutate(base)
      await upsertRows(changedRows(base, next))
      setItems(next)
      return next
    }
    const { items: matched } = autoMatchItems(mutate(base))
    await upsertRows(changedRows(base, matched))
    setItems(matched)
    return matched
  }, [])

  const addItem = useCallback(
    async (input: NewItemInput, owner: { userId: string; role: UserRole }) => {
      const base = itemsRef.current
      const item: TbLookDetail = {
        LD_ID: base.reduce((max, i) => Math.max(max, i.LD_ID), 0) + 1,
        LT_ID: input.LT_ID,
        LS_ID: input.LT_ID === 2 ? 1 : 2,
        LD_Name: input.LD_Name,
        LD_Note: input.LD_Note,
        LD_CreateType: createTypeOf(owner.role),
        LD_CreateBy: null,
        user_id: owner.userId,
        LD_CreateDate: nowLocalIso(),
        LD_CheckBy: null,
        LD_CheckDate: null,
        LD_TakeType: null,
        LD_TakeBy: null,
        LD_TakeDate: null,
        LD_Photo: input.LD_Photo ?? null,
        LD_GroupID: null,
        LD_CatID: input.LD_CatID,
        VerifiedBy: null,
        VerifiedAt: null,
      }
      const next = await apply((list) => [item, ...list])
      return next.find((i) => i.LD_ID === item.LD_ID) ?? item
    },
    [apply],
  )

  // เจ้าของแก้ไขข้อความรายการของตัวเอง (ใช้ได้เฉพาะตอนที่ยังรออนุมัติขึ้นบอร์ด)
  const editItem = useCallback(
    async (id: number, input: NewItemInput) => {
      await apply((list) =>
        list.map((i) =>
          i.LD_ID === id
            ? {
                ...i,
                LD_Name: input.LD_Name,
                LD_Note: input.LD_Note,
                LD_CatID: input.LD_CatID,
                LD_Photo: input.LD_Photo ?? null,
              }
            : i,
        ),
      )
    },
    [apply],
  )

  // เจ้าของยกเลิกรายการของตัวเอง: ปิดรายการ (LS_ID = 5) โดยไม่ลบข้อมูลออกจากฐานข้อมูล
  const cancelOwnItem = useCallback(
    async (id: number) => {
      await apply((list) => list.map((i) => (i.LD_ID === id ? { ...i, LS_ID: 5 as LookStepId } : i)))
    },
    [apply],
  )

  // เจ้าหน้าที่ประชาสัมพันธ์อนุมัติให้โพสต์ขึ้นบอร์ด แล้วจับคู่อัตโนมัติอีกครั้ง
  const approveItem = useCallback(async (id: number) => {
    const checkedAt = nowLocalIso()
    const base = itemsRef.current
    const approved = base.map((i) =>
      i.LD_ID === id ? { ...i, LD_CheckBy: CURRENT_STAFF.ID, LD_CheckDate: checkedAt } : i,
    )
    const { items: matched, matches } = autoMatchItems(approved)
    await upsertRows(changedRows(base, matched))
    setItems(matched)
    return matches
  }, [])

  // ตรวจสอบและจัดกลุ่มรายการที่เข้าคู่อัตโนมัติจากข้อมูลปัจจุบัน
  const runAutoMatch = useCallback(async () => {
    const base = itemsRef.current
    const { items: matched, matches } = autoMatchItems(base)
    if (matches > 0) {
      await upsertRows(changedRows(base, matched))
      setItems(matched)
    }
    return matches
  }, [])

  // จับคู่จริงจากส่วน "รายการที่อาจเกี่ยวข้อง" โดยเจ้าหน้าที่หรือเจ้าของ
  const matchItems = useCallback(async (id: number, otherId: number) => {
    const base = itemsRef.current
    const groupId = base.reduce((max, i) => Math.max(max, i.LD_GroupID ?? 0), 0) + 1
    await apply((list) =>
      list.map((i) =>
        i.LD_ID === id || i.LD_ID === otherId ? { ...i, LD_GroupID: groupId, LS_ID: 3 as LookStepId } : i,
      ),
    )
    return groupId
  }, [apply])

  const updateGroup = useCallback(
    async (id: number, patch: (item: TbLookDetail) => Partial<TbLookDetail>) => {
      const base = itemsRef.current
      const target = base.find((i) => i.LD_ID === id)
      if (!target) return
      await apply((list) =>
        list.map((i) => {
          const inGroup = target.LD_GroupID === null ? i.LD_ID === id : i.LD_GroupID === target.LD_GroupID
          return inGroup ? { ...i, ...patch(i) } : i
        }),
      )
    },
    [apply],
  )

  const confirmReturn = useCallback((id: number) => {
    if (!canAutoMatchWrite) {
      console.warn('ไม่มีสิทธิ์: เพียงเจ้าหน้าที่ประชาสัมพันธ์เท่านั้นที่ยืนยันรับคืนได้')
      return
    }
    return updateGroup(id, () => ({ LS_ID: 4 as LookStepId }))
  }, [updateGroup, canAutoMatchWrite])

  const recordHandover = useCallback(
    (id: number, handover: HandoverInput, verifiedBy: string) => {
      const verifiedAt = nowLocalIso()
      return updateGroup(id, () => ({
        ...handover,
        LS_ID: 5 as LookStepId,
        LD_CheckBy: CURRENT_STAFF.ID,
        LD_CheckDate: verifiedAt,
        VerifiedBy: verifiedBy,
        VerifiedAt: verifiedAt,
      }))
    },
    [updateGroup],
  )

  const cancelItem = useCallback(
    (id: number, verifiedBy?: string) =>
      updateGroup(id, () => ({
        LS_ID: 5 as LookStepId,
        LD_CheckBy: CURRENT_STAFF.ID,
        LD_CheckDate: nowLocalIso(),
        VerifiedBy: verifiedBy ?? null,
        VerifiedAt: nowLocalIso(),
      })),
    [updateGroup],
  )

  // รีเซ็ตข้อมูลตัวอย่าง: ล้างข้อมูลเดิมทั้งหมดใน Supabase แล้วสร้างชุดข้อมูลตัวอย่างใหม่
  const resetItems = useCallback(async () => {
    const { error: deleteError } = await supabase.from(TABLE).delete().gte('LD_ID', 0)
    if (deleteError) throw new Error(deleteError.message)
    const { items: matched } = autoMatchItems(MOCK_ITEMS.map((i) => ({ ...i })))
    await upsertRows(matched)
    setItems(matched)
  }, [])

  return {
    items,
    loading,
    error,
    addItem,
    editItem,
    cancelOwnItem,
    approveItem,
    runAutoMatch,
    matchItems,
    confirmReturn,
    recordHandover,
    cancelItem,
    resetItems,
    reload: load,
  }
}
