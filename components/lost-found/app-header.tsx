import { GraduationCap, LogIn, LogOut, RotateCcw, ShieldCheck, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import { userRoleLabel, type UserRole } from '@/lib/lost-found'

export type Role = 'public' | 'admin'

export type Viewer = { fullName: string; role: UserRole }

export function AppHeader({
  role,
  onRoleChange,
  viewer,
  pendingCount,
  onLogin,
  onLogout,
  onReset,
}: {
  role: Role
  onRoleChange: (role: Role) => void
  viewer: Viewer | null
  pendingCount: number
  onLogin: () => void
  onLogout: () => void
  onReset: () => void
}) {
  const isStaff = viewer?.role === 'staff'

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
          {!viewer && <LoginButton onClick={onLogin} className="md:hidden" />}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isStaff && (
            <div role="tablist" aria-label="สลับมุมมองผู้ใช้งาน" className="flex rounded-lg bg-white/10 p-1">
              <ViewTab active={role === 'public'} onClick={() => onRoleChange('public')} icon={Users}>
                กระดานข่าว
              </ViewTab>
              <ViewTab active={role === 'admin'} onClick={() => onRoleChange('admin')} icon={ShieldCheck}>
                จุดประชาสัมพันธ์
                {pendingCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 flex min-w-5 items-center justify-center rounded-full bg-status-pending px-1.5 text-xs leading-5 font-bold text-white ring-2 ring-brand">
                    {pendingCount}
                    <span className="sr-only"> รายการที่รอดำเนินการ</span>
                  </span>
                )}
              </ViewTab>
            </div>
          )}

          {isStaff && <ResetButton onReset={onReset} />}

          {viewer ? (
            <div className="flex items-center gap-2 rounded-lg bg-white/10 py-1.5 pr-1.5 pl-3">
              <div className="flex min-w-0 flex-col leading-tight">
                <span className="max-w-[10rem] truncate text-sm font-semibold">{viewer.fullName}</span>
                <span className="text-xs text-blue-100">{userRoleLabel(viewer.role)}</span>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 rounded-md bg-white/15 px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-white/25"
              >
                <LogOut className="size-3.5" aria-hidden="true" />
                ออกจากระบบ
              </button>
            </div>
          ) : (
            <LoginButton onClick={onLogin} className="hidden md:inline-flex" />
          )}
        </div>
      </div>
    </header>
  )
}

function ViewTab({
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

function LoginButton({ onClick, className }: { onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-sm font-semibold text-brand shadow-sm transition-colors hover:bg-blue-50',
        className,
      )}
    >
      <LogIn className="size-4" aria-hidden="true" />
      เข้าสู่ระบบ
    </button>
  )
}

function ResetButton({ onReset }: { onReset: () => void }) {
  return (
    <button
      type="button"
      onClick={onReset}
      className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-3 py-2 text-xs font-medium text-blue-50 transition-colors hover:bg-white/10"
    >
      <RotateCcw className="size-3.5" aria-hidden="true" />
      รีเซ็ตข้อมูลตัวอย่าง
    </button>
  )
}
