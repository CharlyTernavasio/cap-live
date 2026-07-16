export function arrayToCSV(data: any[], columns: { key: string; label: string }[]): string {
  const header = columns.map(c => `"${c.label}"`).join(',')
  const rows   = data.map(row =>
    columns.map(c => {
      const val = c.key.split('.').reduce((obj, k) => obj?.[k], row)
      if (val === null || val === undefined) return '""'
      const str = String(val).replace(/"/g, '""')
      return `"${str}"`
    }).join(',')
  )
  return [header, ...rows].join('\n')
}

export function downloadCSV(csv: string, filename: string) {
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function exportToCSV(data: any[], columns: { key: string; label: string }[], filename: string) {
  const csv = arrayToCSV(data, columns)
  downloadCSV(csv, filename)
}
