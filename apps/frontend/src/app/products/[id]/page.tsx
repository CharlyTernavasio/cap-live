'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import Link from 'next/link'

const statusColor: Record<string, string> = {
  IN_STOCK:  'text-emerald-400 bg-emerald-500/10',
  SOLD:      'text-blue-400 bg-blue-500/10',
  ASSIGNED:  'text-violet-400 bg-violet-500/10',
  CREATED:   'text-[#808085] bg-[#F4F7FC]',
  ACTIVE:    'text-cyan-400 bg-cyan-500/10',
  LOST:      'text-red-400 bg-red-500/10',
  DAMAGED:   'text-orange-400 bg-orange-500/10',
  RETIRED:   'text-[#A0A0A8] bg-[#F4F7FC]',
}

const movementIcon: Record<string, string> = {
  SCANNED:          '⬡',
  RECEIVED:         '↓',
  MOVED:            '→',
  SOLD:             '$',
  RETURNED:         '↩',
  MISSING:          '⚠',
  FOUND:            '✓',
  DAMAGED:          '✗',
  ASSIGNED_TO_EVENT:'◆',
}

const locationTypeIcon: Record<string, string> = {
  WAREHOUSE: '🏭', BOX: '📦', STORE: '🏪',
  EVENT_VENUE: '🎪', STAND: '🛍', CHECKPOINT: '📍',
  SPORT_ZONE: '🏃', CUSTOMER: '👤',
}

export default function ProductStockPage() {
  const { id }    = useParams()
  const router    = useRouter()
  const [data, setData]     = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab]       = useState<'overview' | 'sales' | 'assignments' | 'movements'>('overview')

  useEffect(() => {
    if (!id) return
    api.products.stock(id as string)
      .then(d => { setData(d); setLoading(false) })
      .catch(() => setLoading(false))
  }, [id])

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="text-[#A0A0A8] text-sm">Cargando...</div>
    </div>
  )

  if (!data) return (
    <div className="flex items-center justify-center h-full">
      <div className="text-[#A0A0A8] text-sm">Producto no encontrado</div>
    </div>
  )

  const { product, summary, byStatus, byLocation, recentSales, assignments, recentMovements } = data
  const attrs   = product.attributes_json ?? {}
  const images: string[] = Array.isArray(attrs.images)
    ? attrs.images : attrs.imageUrl ? [attrs.imageUrl] : []

  return (
    <div className="p-8 max-w-6xl mx-auto">

      {/* Back */}
      <button onClick={() => router.back()}
        className="text-xs text-[#A0A0A8] hover:text-[#808085] mb-6 flex items-center gap-1 transition-colors">
        ← Volver a productos
      </button>

      {/* Header */}
      <div className="flex items-start gap-6 mb-8">
        {images.length > 0 && (
          <div className="w-24 h-24 rounded-xl overflow-hidden border border-[#D8E2F0] flex-shrink-0">
            <img src={images[0]} alt={product.name} className="w-full h-full object-cover" />
          </div>
        )}
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-semibold text-[#2F2E2E]">{product.name}</h1>
            {summary.belowMinStock && (
              <span className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-full">
                ⚠ Stock bajo
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 text-xs text-[#A0A0A8]">
            <span className="font-mono">{product.sku}</span>
            {product.category && <span>· {product.category}</span>}
            {product.brand    && <span>· {product.brand}</span>}
            {product.vertical && <span>· {product.vertical}</span>}
          </div>
          {product.description && (
            <p className="text-sm text-[#808085] mt-2 max-w-xl">{product.description}</p>
          )}
        </div>
        <Link href={`/assets?productId=${id}`}
          className="bg-[#7B5BF2] hover:bg-[#7B5BF2] text-white text-xs font-medium px-3 py-2 rounded-lg transition-colors whitespace-nowrap">
          Ver assets →
        </Link>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-5 gap-3 mb-8">
        {[
          { label: 'Total unidades', value: summary.total,    color: 'text-[#2F2E2E]' },
          { label: 'En stock',       value: summary.inStock,  color: 'text-emerald-400' },
          { label: 'Vendidas',       value: summary.sold,     color: 'text-blue-400' },
          { label: 'Asignadas',      value: summary.assigned, color: 'text-violet-400' },
          { label: 'Dañadas',        value: summary.damaged,  color: 'text-orange-400' },
        ].map(s => (
          <div key={s.label} className="bg-white border border-[#D8E2F0] rounded-xl p-4 text-center">
            <div className={`text-2xl font-semibold ${s.color}`}>{s.value}</div>
            <div className="text-xs text-[#A0A0A8] mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Prices & values */}
      {(product.sale_price || product.cost_price || summary.stockValue || summary.salesValue) && (
        <div className="grid grid-cols-4 gap-3 mb-8">
          {product.cost_price && (
            <div className="bg-white border border-[#D8E2F0] rounded-xl p-4">
              <div className="text-xs text-[#808085] mb-1">Precio costo</div>
              <div className="text-lg font-semibold text-[#2F2E2E]">
                $ {Number(product.cost_price).toLocaleString('es-AR')}
              </div>
            </div>
          )}
          {product.sale_price && (
            <div className="bg-white border border-[#D8E2F0] rounded-xl p-4">
              <div className="text-xs text-[#808085] mb-1">Precio venta</div>
              <div className="text-lg font-semibold text-emerald-400">
                $ {Number(product.sale_price).toLocaleString('es-AR')}
              </div>
            </div>
          )}
          {summary.stockValue !== null && (
            <div className="bg-white border border-[#D8E2F0] rounded-xl p-4">
              <div className="text-xs text-[#808085] mb-1">Valor en stock</div>
              <div className="text-lg font-semibold text-[#7B5BF2]">
                $ {Number(summary.stockValue).toLocaleString('es-AR')}
              </div>
              <div className="text-xs text-[#A0A0A8]">{summary.inStock} u. × costo</div>
            </div>
          )}
          {summary.salesValue !== null && (
            <div className="bg-white border border-[#D8E2F0] rounded-xl p-4">
              <div className="text-xs text-[#808085] mb-1">Valor vendido</div>
              <div className="text-lg font-semibold text-blue-400">
                $ {Number(summary.salesValue).toLocaleString('es-AR')}
              </div>
              <div className="text-xs text-[#A0A0A8]">{summary.sold} u. × precio venta</div>
            </div>
          )}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-white border border-[#D8E2F0] rounded-xl p-1 w-fit">
        {([
          ['overview',    'Distribución',   summary.total],
          ['sales',       'Ventas',         summary.sold],
          ['assignments', 'Asignaciones',   summary.assigned],
          ['movements',   'Movimientos',    recentMovements.length],
        ] as const).map(([key, label, count]) => (
          <button key={key} onClick={() => setTab(key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === key ? 'bg-[#7B5BF2] text-white' : 'text-[#808085] hover:text-[#2F2E2E]'
            }`}>
            {label}
            <span className={`text-xs px-1.5 py-0.5 rounded-full ${tab === key ? 'bg-[#7B5BF2]' : 'bg-[#F4F7FC]'}`}>
              {count}
            </span>
          </button>
        ))}
      </div>

      {/* Tab: Overview */}
      {tab === 'overview' && (
        <div className="grid grid-cols-2 gap-6">

          {/* By status */}
          <div className="bg-white border border-[#D8E2F0] rounded-xl p-6">
            <h3 className="text-sm font-medium text-[#808085] mb-4">Por estado</h3>
            <div className="space-y-3">
              {byStatus.map((s: any) => {
                const pct = summary.total > 0 ? Math.round((s.count / summary.total) * 100) : 0
                return (
                  <div key={s.status}>
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded ${statusColor[s.status] ?? 'text-[#808085] bg-[#F4F7FC]'}`}>
                        {s.status}
                      </span>
                      <span className="text-xs text-[#808085]">{s.count} ({pct}%)</span>
                    </div>
                    <div className="h-1.5 bg-[#F4F7FC] rounded-full overflow-hidden">
                      <div className="h-full bg-[#7B5BF2] rounded-full transition-all"
                        style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* By location */}
          <div className="bg-white border border-[#D8E2F0] rounded-xl p-6">
            <h3 className="text-sm font-medium text-[#808085] mb-4">Por ubicación</h3>
            <div className="space-y-3">
              {byLocation.map((l: any, i: number) => (
                <div key={i} className="flex items-center justify-between py-2 border-b border-[#E2EAF4] last:border-0">
                  <div className="flex items-center gap-2">
                    <span>{locationTypeIcon[l.location_type] ?? '📍'}</span>
                    <div>
                      <div className="text-sm text-[#4A4A50]">{l.location_name ?? 'Sin ubicación'}</div>
                      <div className="text-xs text-[#A0A0A8]">{l.location_type}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium text-[#4A4A50]">{l.count} u.</div>
                    <div className="text-xs text-[#A0A0A8]">
                      {l.in_stock > 0 && <span className="text-emerald-400">{l.in_stock} stock </span>}
                      {l.sold > 0 && <span className="text-blue-400">{l.sold} vendidas</span>}
                    </div>
                  </div>
                </div>
              ))}
              {byLocation.length === 0 && (
                <div className="text-xs text-[#A0A0A8]">Sin datos de ubicación</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab: Sales */}
      {tab === 'sales' && (
        <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-[#D8E2F0]">
            <span className="text-sm font-medium text-[#4A4A50]">Ventas recientes</span>
          </div>
          {recentSales.length === 0 ? (
            <div className="text-center py-12 text-[#A0A0A8] text-sm">Sin ventas registradas</div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#D8E2F0]">
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Asset</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Cliente</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Tipo</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Ubicación</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Fecha</th>
                </tr>
              </thead>
              <tbody>
                {recentSales.map((s: any) => (
                  <tr key={s.id} className="border-b border-[#E2EAF4] hover:bg-[#F4F7FC]/50 transition-colors">
                    <td className="px-5 py-3">
                      <Link href={`/assets/${s.id}`}
                        className="text-sm font-mono text-[#7B5BF2] hover:text-[#9B7BFF]">
                        {s.serial_number}
                      </Link>
                    </td>
                    <td className="px-5 py-3">
                      <div className="text-sm text-[#4A4A50]">{s.party_name ?? '—'}</div>
                      <div className="text-xs text-[#A0A0A8]">{s.party_email}</div>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs text-[#808085]">{s.party_type ?? '—'}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs text-[#808085]">{s.location_name ?? '—'}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs text-[#A0A0A8]">
                        {new Date(s.sold_at).toLocaleDateString('es-AR')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Tab: Assignments */}
      {tab === 'assignments' && (
        <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-[#D8E2F0]">
            <span className="text-sm font-medium text-[#4A4A50]">Asignaciones activas</span>
          </div>
          {assignments.length === 0 ? (
            <div className="text-center py-12 text-[#A0A0A8] text-sm">Sin asignaciones activas</div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#D8E2F0]">
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Asset</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Asignado a</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Tipo</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Ubicación</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Desde</th>
                </tr>
              </thead>
              <tbody>
                {assignments.map((a: any) => (
                  <tr key={a.id} className="border-b border-[#E2EAF4] hover:bg-[#F4F7FC]/50 transition-colors">
                    <td className="px-5 py-3">
                      <Link href={`/assets/${a.id}`}
                        className="text-sm font-mono text-[#7B5BF2] hover:text-[#9B7BFF]">
                        {a.serial_number}
                      </Link>
                    </td>
                    <td className="px-5 py-3">
                      <div className="text-sm text-[#4A4A50]">{a.party_name ?? '—'}</div>
                      <div className="text-xs text-[#A0A0A8]">{a.party_email}</div>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs text-violet-400">{a.ownership_type ?? '—'}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs text-[#808085]">{a.location_name ?? '—'}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs text-[#A0A0A8]">
                        {a.started_at ? new Date(a.started_at).toLocaleDateString('es-AR') : '—'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Tab: Movements */}
      {tab === 'movements' && (
        <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-[#D8E2F0]">
            <span className="text-sm font-medium text-[#4A4A50]">Movimientos recientes</span>
          </div>
          {recentMovements.length === 0 ? (
            <div className="text-center py-12 text-[#A0A0A8] text-sm">Sin movimientos registrados</div>
          ) : (
            <div className="divide-y divide-gray-800/50">
              {recentMovements.map((m: any, i: number) => (
                <div key={i} className="flex items-center gap-4 px-5 py-3">
                  <div className="w-7 h-7 rounded-lg bg-[#F4F7FC] flex items-center justify-center text-sm flex-shrink-0">
                    {movementIcon[m.event_type] ?? '·'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-[#4A4A50]">{m.event_type}</span>
                      <span className="text-xs font-mono text-[#A0A0A8]">{m.serial_number}</span>
                      {m.location_name && (
                        <span className="text-xs text-[#A0A0A8]">→ {m.location_name}</span>
                      )}
                    </div>
                    {m.source && <div className="text-xs text-[#B0B0B8]">vía {m.source}</div>}
                  </div>
                  <span className="text-xs text-[#A0A0A8] flex-shrink-0">
                    {new Date(m.created_at).toLocaleString('es-AR', {
                      day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
