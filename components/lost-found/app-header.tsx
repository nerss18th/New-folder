import { GraduationCap, RotateCcw, ShieldCheck, Users } from 'lucide-react'
import { cn } from '@/lib/utils'

export type Role = 'public' | 'admin'

export function AppHeader({
  role,
  onRoleChange,
  pendingCount,
  onReset,
}: {
  role: Role
  onRoleChange: (role: Role) => void
  pendingCount: number
  onReset: () => void
}) {
  return (
    <header className="sticky top-0 z-30 bg-brand text-white shadow-md">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-white/15">
              <GraduationCap className="size-6" aria-hidden="true" />
            </div>
            <div className="leading-tight">
              <p className="font-bold tracking-tight">NCU Lost & Found</p>
              <p className="text-xs text-blue-100">มหาวิทยาลัยนอร์ท-เชียงใหม่</p>
            </div>
          </div>
          <ResetButton onReset={onReset} className="md:hidden" />
        </div>

        <div className="flex items-center gap-2">
          <div role="tablist" aria-label="สลับมุมมองผู้ใช้งาน" className="flex flex-1 rounded-lg bg-white/10 p-1 md:flex-none">
            <RoleTab active={role === 'public'} onClick={() => onRoleChange('public')} icon={Users}>
              นักศึกษา / ทั่วไป
            </RoleTab>
            <RoleTab active={role === 'admin'} onClick={() => onRoleChange('admin')} icon={ShieldCheck}>
              เจ้าหน้าที่ประชาสัมพันธ์
              {pendingCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex min-w-5 items-center justify-center rounded-full bg-status-pending px-1.5 text-xs leading-5 font-bold text-white ring-2 ring-brand">
                  {pendingCount}
                  <span className="sr-only"> รายการที่รอดำเนินการ</span>
                </span>
              )}
            </RoleTab>
          </div>
          <ResetButton onReset={onReset} className="hidden md:inline-flex" />
        </div>
      </div>
    </header>
  )
}

function RoleTab({
  active,
  onClick,
  icon: Icon,
  children,
}: {
  active: boolean
  onClick: () => void
  icon: typeof Users
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        'relative inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors md:flex-none',
        active ? 'bg-white text-brand shadow-sm' : 'text-blue-50 hover:bg-white/10',
      )}
    >
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      {children}
    </button>
  )
}

function ResetButton({ onReset, className }: { onReset: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onReset}
      className={cn(
        'items-center gap-1.5 rounded-lg border border-white/25 px-3 py-2 text-xs font-medium text-blue-50 transition-colors hover:bg-white/10',
        'inline-flex',
        className,
      )}
    >
      <RotateCcw className="size-3.5" aria-hidden="true" />
      รีเซ็ตข้อมูลตัวอย่าง
    </button>
  )
}
