import React from 'react'

interface FormFieldProps {
  label:    string
  required?: boolean
  hint?:    string
  children: React.ReactNode
}

export function FormField({ label, required, hint, children }: FormFieldProps) {
  return (
    <div>
      <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-body)' }}>
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
        {hint && <span className="ml-1 font-normal" style={{ color: 'var(--color-muted)' }}>— {hint}</span>}
      </label>
      {children}
    </div>
  )
}

export const inputClass = [
  'w-full rounded-lg px-3 py-2 text-sm transition-colors',
  'border focus:outline-none focus:ring-2 focus:ring-violet-300',
  'placeholder-gray-400',
].join(' ') + ' bg-[#F4F7FC] border-[#D8E2F0] text-[#2F2E2E]'

export const selectClass = inputClass

export function SubmitRow({
  onCancel, loading, label,
}: { onCancel: () => void; loading: boolean; label: string }) {
  return (
    <div className="flex gap-3 pt-2">
      <button type="button" onClick={onCancel}
        className="flex-1 py-2 rounded-lg text-sm font-medium transition-colors border"
        style={{ borderColor: 'var(--color-border)', color: 'var(--color-body)', backgroundColor: 'transparent' }}>
        Cancelar
      </button>
      <button type="submit" disabled={loading}
        className="flex-1 py-2 rounded-lg text-sm font-medium text-white transition-colors disabled:opacity-50"
        style={{ backgroundColor: loading ? 'var(--color-muted)' : 'var(--color-accent)' }}>
        {loading ? 'Guardando...' : label}
      </button>
    </div>
  )
}
