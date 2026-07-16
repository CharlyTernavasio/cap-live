'use client'
import { useState } from 'react'
import { exportToCSV } from '@/lib/csv'

interface Props {
  data:     any[]
  columns:  { key: string; label: string }[]
  filename: string
  label?:   string
  disabled?: boolean
}

export function ExportButton({ data, columns, filename, label = 'Exportar CSV', disabled }: Props) {
  const [exporting, setExporting] = useState(false)

  function handleExport() {
    if (!data.length) return
    setExporting(true)
    try {
      exportToCSV(data, columns, filename)
    } finally {
      setTimeout(() => setExporting(false), 500)
    }
  }

  return (
    <button onClick={handleExport} disabled={disabled || exporting || !data.length}
      className="flex items-center gap-2 bg-[#F4F7FC] hover:bg-[#E2EAF4] disabled:opacity-40 text-[#4A4A50] text-xs font-medium px-3 py-2 rounded-lg transition-colors border border-[#D8E2F0]">
      <span>{exporting ? '⟳' : '↓'}</span>
      {exporting ? 'Exportando...' : label}
    </button>
  )
}
