'use client'

interface Props {
  title?:    string
  label?:    string
  icon?:     string
  open:      boolean
  onToggle:  () => void
  children:  React.ReactNode
  summary?:  string  // texto que se muestra cuando está colapsado
}

export function CollapsibleSection({ title, label, icon, open, onToggle, children, summary }: Props) {
  const displayLabel = title ?? label ?? ''

  return (
    <div className="border border-[#D8E2F0] rounded-xl overflow-hidden">
      <button type="button" onClick={onToggle}
        className="w-full flex items-center justify-between px-4 py-3 bg-[#F4F7FC] hover:bg-[#EDF2FA] transition-colors">
        <div className="flex items-center gap-2 min-w-0">
          {icon && <span>{icon}</span>}
          <span className="text-sm font-medium text-[#4A4A50]">{displayLabel}</span>
          {!open && summary && (
            <span className="text-xs text-[#A0A0A8] truncate ml-2">— {summary}</span>
          )}
        </div>
        <span className="text-[#A0A0A8] text-xs flex-shrink-0 ml-2">{open ? '▲' : '▼'}</span>
      </button>
      {open && <div className="p-4 space-y-3">{children}</div>}
    </div>
  )
}
