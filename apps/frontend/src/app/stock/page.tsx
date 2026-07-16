'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import Link from 'next/link'
import { ExportButton } from '@/components/ui/ExportButton'

const statusColor: Record<string, string> = {
  IN_STOCK:  'text-emerald-400',
  SOLD:      'text-blue-400',
  ASSIGNED:  'text-violet-400',
  CREATED:   'text-[#808085]',
  ACTIVE:    'text-cyan-400',
  LOST:      'text-red-400',
  DAMAGED:   'text-orange-400',
  RETIRED:   'text-[#A0A0A8]',
}

const locationTypeIcon: Record<string, string> = {
  WAREHOUSE: '🏭', BOX: '📦', STORE: '🏪',
  EVENT_VENUE: '🎪', STAND: '🛍', CHECKPOINT: '📍',
  SPORT_ZONE: '🏃', CUSTOMER: '👤',
}

const STOCK_COLUMNS = [
  { key: 'serial_number', label: 'Serial' },
  { key: 'product_name',  label: 'Producto' },
  { key: 'product_sku',   label: 'SKU' },
  { key: 'status',        label: 'Estado' },
  { key: 'location_name', label: 'Ubicación' },
]

export default function StockPage() {
  const [locations, setLocations] = useState<any[]>([])
  const [assets, setAssets]       = useState<any[]>([])
  const [selected, setSelected]   = useState<string>('all')
  const [loading, setLoading]     = useState(true)
  const [filter, setFilter]       = useState('')

  useEffect(() => {
    Promise.all([api.locations.list(), api.assets.list()])
      .then(([l, a]) => { setLocations(l); setAssets(a); setLoading(false) })
  }, [])

  const byLocation = assets.reduce((acc: Record<string, any[]>, a) => {
    const key = a.current_location_id ?? 'unassigned'
    if (!acc[key]) acc[key] = []
    acc[key].push(a)
    return acc
  }, {})

  const filteredAssets = assets.filter(a => {
    const matchesLocation = selected === 'all' || a.current_location_id === selected
    const matchesFilter   = !filter ||
      (a.serial_number ?? '').toLowerCase().includes(filter.toLowerCase()) ||
      (a.product_name  ?? '').toLowerCase().includes(filter.toLowerCase()) ||
      (a.product_sku   ?? '').toLowerCase().includes(filter.toLowerCase())
    return matchesLocation && matchesFilter
  })

  const statusSummary = filteredAssets.reduce((acc: Record<string, number>, a) => {
    acc[a.status] = (acc[a.status] ?? 0) + 1
    return acc
  }, {})

  const selectedLocation = locations.find(l => l.id === selected)

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-[#2F2E2E]">Reporte de Stock</h1>
          <p className="text-sm text-[#808085] mt-1">Distribución de activos por ubicación</p>
        </div>
        <ExportButton
          data={filteredAssets}
          columns={STOCK_COLUMNS}
          filename={`stock-${new Date().toISOString().split('T')[0]}.csv`}
        />
      </div>

      <div className="grid grid-cols-4 gap-6">
        <div className="col-span-1">
          <div className="text-xs font-medium text-[#808085] uppercase tracking-wide mb-3">Ubicaciones</div>
          <div className="space-y-1">
            <button onClick={() => setSelected('all')}
              className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors ${
                selected === 'all' ? 'bg-[#7B5BF2]/15 text-[#9B7BFF]' : 'text-[#808085] hover:bg-[#F4F7FC]/60 hover:text-[#2F2E2E]'
              }`}>
              <div className="flex items-center justify-between">
                <span className="text-sm">🗂 Todas</span>
                <span className="text-xs text-[#A0A0A8]">{assets.length}</span>
              </div>
            </button>

            {byLocation['unassigned']?.length > 0 && (
              <button onClick={() => setSelected('unassigned')}
                className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors ${
                  selected === 'unassigned' ? 'bg-[#7B5BF2]/15 text-[#9B7BFF]' : 'text-[#808085] hover:bg-[#F4F7FC]/60 hover:text-[#2F2E2E]'
                }`}>
                <div className="flex items-center justify-between">
                  <span className="text-sm">⚠ Sin ubicación</span>
                  <span className="text-xs text-red-400">{byLocation['unassigned']?.length ?? 0}</span>
                </div>
              </button>
            )}

            {locations.map(l => {
              const count = byLocation[l.id]?.length ?? 0
              return (
                <button key={l.id} onClick={() => setSelected(l.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors ${
                    selected === l.id ? 'bg-[#7B5BF2]/15 text-[#9B7BFF]' : 'text-[#808085] hover:bg-[#F4F7FC]/60 hover:text-[#2F2E2E]'
                  }`}>
                  <div className="flex items-center justify-between">
                    <span className="text-sm truncate">
                      {locationTypeIcon[l.location_type] ?? '📍'} {l.name}
                    </span>
                    <span className={`text-xs flex-shrink-0 ml-2 ${count > 0 ? 'text-[#808085]' : 'text-[#B0B0B8]'}`}>
                      {count}
                    </span>
                  </div>
                  <div className="text-xs text-[#A0A0A8] mt-0.5">{l.location_type}</div>
                </button>
              )
            })}
          </div>
        </div>

        <div className="col-span-3 space-y-4">
          <div className="grid grid-cols-4 gap-3">
            <div className="bg-white border border-[#D8E2F0] rounded-xl p-4 col-span-1">
              <div className="text-2xl font-semibold text-[#2F2E2E]">{filteredAssets.length}</div>
              <div className="text-xs text-[#808085] mt-1">
                {selected === 'all' ? 'Total assets' : selectedLocation?.name ?? 'Assets'}
              </div>
            </div>
            {Object.entries(statusSummary).slice(0, 3).map(([status, count]) => (
              <div key={status} className="bg-white border border-[#D8E2F0] rounded-xl p-4">
                <div className={`text-2xl font-semibold ${statusColor[status] ?? 'text-[#4A4A50]'}`}>{count as number}</div>
                <div className="text-xs text-[#808085] mt-1">{status}</div>
              </div>
            ))}
          </div>

          {Object.keys(statusSummary).length > 0 && (
            <div className="bg-white border border-[#D8E2F0] rounded-xl p-5">
              <div className="text-xs font-medium text-[#808085] mb-4">Distribución por estado</div>
              <div className="space-y-2">
                {Object.entries(statusSummary).map(([status, count]) => {
                  const pct = Math.round(((count as number) / filteredAssets.length) * 100)
                  return (
                    <div key={status}>
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-xs font-medium ${statusColor[status] ?? 'text-[#808085]'}`}>{status}</span>
                        <span className="text-xs text-[#A0A0A8]">{count as number} ({pct}%)</span>
                      </div>
                      <div className="h-1.5 bg-[#F4F7FC] rounded-full overflow-hidden">
                        <div className="h-full bg-[#7B5BF2] rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden">
            <div className="flex items-center gap-3 px-5 py-3 border-b border-[#D8E2F0]">
              <input type="text" placeholder="Buscar assets..."
                value={filter} onChange={e => setFilter(e.target.value)}
                className="flex-1 bg-[#F4F7FC] border border-[#D8E2F0] rounded-lg px-3 py-1.5 text-sm text-[#2F2E2E] placeholder-gray-600 focus:outline-none focus:border-gray-600"
              />
              <span className="text-xs text-[#A0A0A8] flex-shrink-0">{filteredAssets.length} assets</span>
            </div>

            {loading ? (
              <div className="text-center py-8 text-[#A0A0A8] text-sm">Cargando...</div>
            ) : filteredAssets.length === 0 ? (
              <div className="text-center py-8 text-[#A0A0A8] text-sm">Sin assets en esta ubicación</div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[#D8E2F0]">
                    <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Serial</th>
                    <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Producto</th>
                    <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Estado</th>
                    <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Ubicación</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAssets.map((a: any) => (
                    <tr key={a.id} className="border-b border-[#E2EAF4] hover:bg-[#F4F7FC]/50 transition-colors">
                      <td className="px-5 py-3">
                        <Link href={`/assets/${a.id}`}
                          className="text-sm font-mono text-[#7B5BF2] hover:text-[#9B7BFF] transition-colors">
                          {a.serial_number ?? a.id.substring(0, 8)}
                        </Link>
                      </td>
                      <td className="px-5 py-3">
                        <div className="text-sm text-[#4A4A50]">{a.product_name}</div>
                        <div className="text-xs text-[#A0A0A8] font-mono">{a.product_sku}</div>
                      </td>
                      <td className="px-5 py-3">
                        <span className={`text-xs font-medium ${statusColor[a.status] ?? 'text-[#808085]'}`}>
                          {a.status}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span className="text-xs text-[#808085]">{a.location_name ?? '—'}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
