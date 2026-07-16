'use client'
import { createContext, useContext, useState, useCallback } from 'react'

interface ConfirmOptions {
  title:       string
  message:     string
  confirmLabel?: string
  cancelLabel?:  string
  variant?:    'danger' | 'warning' | 'info'
}

interface ConfirmContextValue {
  confirm: (options: ConfirmOptions) => Promise<boolean>
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null)

interface DialogState extends ConfirmOptions {
  resolve: (value: boolean) => void
}

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [dialog, setDialog] = useState<DialogState | null>(null)

  const confirm = useCallback((options: ConfirmOptions): Promise<boolean> => {
    return new Promise(resolve => {
      setDialog({ ...options, resolve })
    })
  }, [])

  function handleConfirm() {
    dialog?.resolve(true)
    setDialog(null)
  }

  function handleCancel() {
    dialog?.resolve(false)
    setDialog(null)
  }

  const variantStyles = {
    danger:  { btn: 'bg-red-600 hover:bg-red-500',    icon: '🗑', iconBg: 'bg-red-500/10 text-red-400' },
    warning: { btn: 'bg-yellow-600 hover:bg-yellow-500', icon: '⚠', iconBg: 'bg-yellow-500/10 text-yellow-400' },
    info:    { btn: 'bg-[#7B5BF2] hover:bg-[#7B5BF2]', icon: 'ℹ', iconBg: 'bg-[#7B5BF2]/10 text-[#7B5BF2]' },
  }

  const variant = dialog?.variant ?? 'danger'
  const styles  = variantStyles[variant]

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      {dialog && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={handleCancel} />
          <div className="relative w-full max-w-sm bg-white border border-[#D8E2F0] rounded-2xl shadow-2xl p-6">
            <div className="flex items-start gap-4 mb-5">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0 ${styles.iconBg}`}>
                {styles.icon}
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#2F2E2E] mb-1">{dialog.title}</h3>
                <p className="text-sm text-[#808085]">{dialog.message}</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={handleCancel}
                className="flex-1 bg-[#F4F7FC] hover:bg-[#E2EAF4] text-[#4A4A50] text-sm font-medium py-2.5 rounded-lg transition-colors">
                {dialog.cancelLabel ?? 'Cancelar'}
              </button>
              <button onClick={handleConfirm}
                className={`flex-1 text-white text-sm font-medium py-2.5 rounded-lg transition-colors ${styles.btn}`}>
                {dialog.confirmLabel ?? 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  )
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext)
  if (!ctx) throw new Error('useConfirm must be used within ConfirmProvider')
  return ctx.confirm
}
