'use client'
import { useState, useEffect, useRef } from 'react'
import { useAlerts } from '@/hooks/useAlerts'
import Link from 'next/link'

export function AlertsBell() {
  const { alerts } = useAlerts()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  if (!alerts) return null
  const total = alerts.totalAlerts

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(o => !o)}
        className="relative flex items-center justify-center w-8 h-8 rounded-lg transition-colors hover:bg-white/10">
        <span className="text-base text-white/60">🔔</span>
        {total > 0 && (
          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-white text-xs flex items-center justify-center font-medium"
            style={{ backgroundColor: '#EF4444' }}>
            {total > 9 ? '9+' : total}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute bottom-10 left-0 w-80 rounded-xl shadow-2xl z-50 overflow-hidden border"
          style={{ backgroundColor: '#FFFFFF', borderColor: 'var(--color-border)', boxShadow: '0 8px 32px rgba(9,24,77,0.15)' }}>
          <div className="flex items-center justify-between px-4 py-3 border-b"
            style={{ borderColor: 'var(--color-border)' }}>
            <span className="text-sm font-medium" style={{ color: 'var(--color-title)' }}>Alertas</span>
            <span className="text-xs" style={{ color: 'var(--color-muted)' }}>{total} activas</span>
          </div>

          <div className="max-h-80 overflow-auto divide-y" style={{ borderColor: 'var(--color-border)', backgroundColor: '#FFFFFF' }}>
            {alerts.lowStock.map((p: any) => (
              <Link key={p.id} href={`/products/${p.id}`} onClick={() => setOpen(false)}
                className="flex items-start gap-3 px-4 py-3 hover:bg-gray-50 transition-colors">
                <span className="text-base flex-shrink-0 mt-0.5">📦</span>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium text-red-600">Stock bajo</div>
                  <div className="text-xs truncate" style={{ color: 'var(--color-title)' }}>{p.name}</div>
                  <div className="text-xs" style={{ color: 'var(--color-muted)' }}>
                    {p.stock_count} en stock · mínimo {p.min_stock}
                  </div>
                </div>
              </Link>
            ))}
            {alerts.recentDamaged.map((a: any) => (
              <Link key={a.id} href={`/assets/${a.id}`} onClick={() => setOpen(false)}
                className="flex items-start gap-3 px-4 py-3 hover:bg-gray-50 transition-colors">
                <span className="text-base flex-shrink-0 mt-0.5">⚠</span>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium text-orange-600">Asset dañado</div>
                  <div className="text-xs font-mono" style={{ color: 'var(--color-title)' }}>{a.serial_number}</div>
                </div>
              </Link>
            ))}
            {total === 0 && (
              <div className="text-center py-8 text-sm" style={{ color: 'var(--color-muted)' }}>
                ✓ Sin alertas activas
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
