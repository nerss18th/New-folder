'use client'

import { useEffect } from 'react'
import { CheckCircle2, Info, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export type ToastMessage = { id: number; text: string; tone: 'success' | 'info' }

export function Toast({ toast, onDismiss }: { toast: ToastMessage | null; onDismiss: () => void }) {
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(onDismiss, 6000)
    return () => clearTimeout(t)
  }, [toast, onDismiss])

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
      {toast && (
        <div
          key={toast.id}
          role="status"
          className={cn(
            'pointer-events-auto flex w-full max-w-md animate-in items-start gap-3 rounded-xl p-4 text-sm text-white shadow-xl fade-in slide-in-from-bottom-4',
            toast.tone === 'success' ? 'bg-emerald-600' : 'bg-slate-800',
          )}
        >
          {toast.tone === 'success' ? (
            <CheckCircle2 className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          ) : (
            <Info className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          )}
          <p className="flex-1 leading-relaxed">{toast.text}</p>
          <button type="button" onClick={onDismiss} className="rounded p-0.5 hover:bg-white/15">
            <X className="size-4" aria-hidden="true" />
            <span className="sr-only">ปิดการแจ้งเตือน</span>
          </button>
        </div>
      )}
    </div>
  )
}
