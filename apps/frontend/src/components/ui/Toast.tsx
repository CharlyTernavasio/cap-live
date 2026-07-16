'use client'
import { createContext, useContext, useState, useCallback, ReactNode } from 'react'

type ToastType = 'success' | 'error' | 'warning' | 'info'

interface Toast {
  id:      number
  type:    ToastType
  title:   string
  message?: string
}

interface ToastContextValue {
  success: (title: string, message?: string) => void
  error:   (title: string, message?: string) => void
  warning: (title: string, message?: string) => void
  info:    (title: string, message?: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const toastStyle: Record<ToastType, { bg: string; border: string; icon: string; titleColor: string }> = {
  success: { bg: '#F0FDF4', border: '#86EFAC', icon: '✓', titleColor: '#166534' },
  error:   { bg: '#FEF2F2', border: '#FCA5A5', icon: '✕', titleColor: '#991B1B' },
  warning: { bg: '#FFFBEB', border: '#FCD34D', icon: '⚠', titleColor: '#92400E' },
  info:    { bg: '#EFF6FF', border: '#93C5FD', icon: 'ℹ', titleColor: '#1E40AF' },
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const add = useCallback((type: ToastType, title: string, message?: string) => {
    const id = Date.now()
    setToasts(prev => [...prev, { id, type, title, message }])
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000)
  }, [])

  const value: ToastContextValue = {
    success: (t, m) => add('success', t, m),
    error:   (t, m) => add('error',   t, m),
    warning: (t, m) => add('warning', t, m),
    info:    (t, m) => add('info',    t, m),
  }

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 space-y-2 pointer-events-none">
        {toasts.map(t => {
          const s = toastStyle[t.type]
          return (
            <div key={t.id}
              className="pointer-events-auto rounded-xl px-4 py-3 shadow-lg border min-w-64 max-w-sm"
              style={{ backgroundColor: s.bg, borderColor: s.border }}>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium" style={{ color: s.titleColor }}>{s.icon} {t.title}</span>
              </div>
              {t.message && (
                <div className="text-xs mt-0.5 ml-5" style={{ color: 'var(--color-body)' }}>{t.message}</div>
              )}
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
