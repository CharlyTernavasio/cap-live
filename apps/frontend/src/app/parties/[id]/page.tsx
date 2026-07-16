'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import Link from 'next/link'

const partyTypeColor: Record<string, string> = {
  CUSTOMER:     'text-blue-400 bg-blue-500/10',
  FAN:          'text-pink-400 bg-pink-500/10',
  ATHLETE:      'text-emerald-400 bg-emerald-500/10',
  ORGANIZATION: 'text-violet-400 bg-violet-500/10',
  STAFF:        'text-[#808085] bg-[#F4F7FC]',
  SPONSOR:      'text-yellow-400 bg-yellow-500/10',
}

const orderStatusColor: Record<string, string> = {
  DRAFT:      'text-[#808085] bg-[#F4F7FC]',
  CONFIRMED:  'text-blue-400 bg-blue-500/10',
  PROCESSING: 'text-yellow-400 bg-yellow-500/10',
  SHIPPED:    'text-[#7B5BF2] bg-[#7B5BF2]/10',
  DELIVERED:  'text-emerald-400 bg-emerald-500/10',
  CANCELLED:  'text-red-400 bg-red-500/10',
}

const channelColor: Record<string, string> = {
  RETAIL:    'text-pink-400',
  WHOLESALE: 'text-violet-400',
  ONLINE:    'text-cyan-400',
  INTERNAL:  'text-[#808085]',
}

const assetStatusColor: Record<string, string> = {
  IN_STOCK:  'text-emerald-400',
  SOLD:      'text-blue-400',
  ASSIGNED:  'text-violet-400',
  ACTIVE:    'text-cyan-400',
  DAMAGED:   'text-orange-400',
}

type Tab = 'orders' | 'assets' | 'history' | 'engagement'

export default function PartyDetailPage() {
  const { id }  = useParams()
  const router  = useRouter()
  const [data, setData]     = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab]       = useState<Tab>('orders')

  useEffect(() => {
    if (!id) return
    api.parties.detail(id as string)
      .then(d => { setData(d); setLoading(false) })
      .catch(() => setLoading(false))
  }, [id])

  if (loading) return <div className="flex items-center justify-center h-full"><div className="text-[#A0A0A8] text-sm">Cargando...</div></div>
  if (!data)   return <div className="flex items-center justify-center h-full"><div className="text-[#A0A0A8] text-sm">Cliente no encontrado</div></div>

  const { party, orders, currentAssets, ownershipHistory, engagementEvents, summary } = data

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <button onClick={() => router.back()}
        className="text-xs text-[#A0A0A8] hover:text-[#808085] mb-6 flex items-center gap-1 transition-colors">
        ← Volver
      </button>

      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-semibold text-[#2F2E2E]">{party.name}</h1>
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${partyTypeColor[party.party_type] ?? 'text-[#808085] bg-[#F4F7FC]'}`}>
              {party.party_type}
            </span>
          </div>
          {party.legal_name && <div className="text-sm text-[#808085]">{party.legal_name}</div>}
          <div className="flex items-center gap-4 mt-1 text-xs text-[#A0A0A8]">
            {party.email && <span>{party.email}</span>}
            {party.phone && <span>{party.phone}</span>}
            {party.tax_id && <span className="font-mono">{party.tax_id}</span>}
          </div>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Órdenes',      value: summary.totalOrders,       color: 'text-[#7B5BF2]' },
          { label: 'Total gastado', value: `$ ${Number(summary.totalSpent).toLocaleString('es-AR', { minimumFractionDigits: 0 })}`, color: 'text-emerald-400' },
          { label: 'Assets en posesión', value: summary.assetsOwned, color: 'text-violet-400' },
          { label: 'Interacciones', value: summary.totalInteractions, color: 'text-pink-400' },
        ].map(k => (
          <div key={k.label} className="bg-white border border-[#D8E2F0] rounded-xl p-4 text-center">
            <div className={`text-2xl font-semibold ${k.color}`}>{k.value}</div>
            <div className="text-xs text-[#A0A0A8] mt-1">{k.label}</div>
          </div>
        ))}
      </div>

      {/* Datos fiscales */}
      {(party.tax_id || party.tax_condition || party.tax_address) && (
        <div className="bg-white border border-[#D8E2F0] rounded-xl p-5 mb-6">
          <div className="text-xs font-medium text-[#808085] mb-3">Datos fiscales</div>
          <div className="grid grid-cols-3 gap-4">
            {party.tax_id && (
              <div>
                <div className="text-xs text-[#A0A0A8] mb-0.5">CUIT / Tax ID</div>
                <div className="text-sm font-mono text-[#4A4A50]">{party.tax_id}</div>
              </div>
            )}
            {party.tax_condition && (
              <div>
                <div className="text-xs text-[#A0A0A8] mb-0.5">Condición IVA</div>
                <div className="text-sm text-[#4A4A50]">{party.tax_condition}</div>
              </div>
            )}
            {party.tax_address && (
              <div>
                <div className="text-xs text-[#A0A0A8] mb-0.5">Domicilio fiscal</div>
                <div className="text-sm text-[#4A4A50]">{party.tax_address}</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-white border border-[#D8E2F0] rounded-xl p-1 w-fit">
        {([
          ['orders',     'Órdenes',        orders.length],
          ['assets',     'Assets actuales', currentAssets.length],
          ['history',    'Historial',       ownershipHistory.length],
          ['engagement', 'Engagement',      engagementEvents.length],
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

      {/* Tab: Orders */}
      {tab === 'orders' && (
        <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden">
          {orders.length === 0 ? (
            <div className="text-center py-12 text-[#A0A0A8] text-sm">Sin órdenes</div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#D8E2F0]">
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Orden</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Canal</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Comprobante</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Assets</th>
                  <th className="text-right px-5 py-3 text-xs font-medium text-[#808085]">Total</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Estado</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Fecha</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {orders.map((o: any) => (
                  <tr key={o.id} className="border-b border-[#E2EAF4] hover:bg-[#F4F7FC]/50 transition-colors">
                    <td className="px-5 py-3">
                      <span className="text-sm font-mono text-[#7B5BF2]">{o.order_number}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`text-xs ${channelColor[o.channel] ?? 'text-[#808085]'}`}>{o.channel}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs text-[#808085]">Fact. {o.invoice_type}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs text-[#808085]">{o.asset_count} u.</span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span className="text-sm text-[#4A4A50]">
                        $ {Number(o.total_amount).toLocaleString('es-AR', { minimumFractionDigits: 0 })}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded ${orderStatusColor[o.status] ?? ''}`}>
                        {o.status}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs text-[#A0A0A8]">
                        {new Date(o.created_at).toLocaleDateString('es-AR')}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <Link href={`/orders/${o.id}`}
                        className="text-xs text-[#7B5BF2] hover:text-[#9B7BFF]">Ver →</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Tab: Current assets */}
      {tab === 'assets' && (
        <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden">
          {currentAssets.length === 0 ? (
            <div className="text-center py-12 text-[#A0A0A8] text-sm">Sin assets en posesión</div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#D8E2F0]">
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Serial</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Producto</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Estado</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Tipo</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Ubicación</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Desde</th>
                </tr>
              </thead>
              <tbody>
                {currentAssets.map((a: any) => (
                  <tr key={a.id} className="border-b border-[#E2EAF4] hover:bg-[#F4F7FC]/50 transition-colors">
                    <td className="px-5 py-3">
                      <Link href={`/assets/${a.id}`}
                        className="text-sm font-mono text-[#7B5BF2] hover:text-[#9B7BFF]">
                        {a.serial_number}
                      </Link>
                    </td>
                    <td className="px-5 py-3">
                      <div className="text-sm text-[#4A4A50]">{a.product_name}</div>
                      <div className="text-xs text-[#A0A0A8] font-mono">{a.product_sku}</div>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`text-xs font-medium ${assetStatusColor[a.status] ?? 'text-[#808085]'}`}>
                        {a.status}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs text-violet-400">{a.ownership_type}</span>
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

      {/* Tab: Ownership history */}
      {tab === 'history' && (
        <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden">
          {ownershipHistory.length === 0 ? (
            <div className="text-center py-12 text-[#A0A0A8] text-sm">Sin historial</div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#D8E2F0]">
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Asset</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Producto</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Tipo</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Desde</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Hasta</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Estado</th>
                </tr>
              </thead>
              <tbody>
                {ownershipHistory.map((h: any, i: number) => (
                  <tr key={i} className="border-b border-[#E2EAF4] hover:bg-[#F4F7FC]/50 transition-colors">
                    <td className="px-5 py-3">
                      <Link href={`/assets/${h.asset_id}`}
                        className="text-sm font-mono text-[#7B5BF2] hover:text-[#9B7BFF]">
                        {h.serial_number}
                      </Link>
                    </td>
                    <td className="px-5 py-3">
                      <div className="text-sm text-[#4A4A50]">{h.product_name}</div>
                      <div className="text-xs text-[#A0A0A8] font-mono">{h.product_sku}</div>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs text-violet-400">{h.ownership_type}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs text-[#808085]">
                        {new Date(h.started_at).toLocaleDateString('es-AR')}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs text-[#A0A0A8]">
                        {h.ended_at ? new Date(h.ended_at).toLocaleDateString('es-AR') : '—'}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`text-xs font-medium ${h.active ? 'text-emerald-400' : 'text-[#A0A0A8]'}`}>
                        {h.active ? 'Activo' : 'Histórico'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Tab: Engagement */}
      {tab === 'engagement' && (
        <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden">
          {engagementEvents.length === 0 ? (
            <div className="text-center py-12 text-[#A0A0A8] text-sm">Sin interacciones</div>
          ) : (
            <div className="divide-y divide-gray-800/50">
              {engagementEvents.map((e: any, i: number) => (
                <div key={i} className="flex items-center gap-4 px-5 py-3">
                  <div className="w-8 h-8 rounded-lg bg-pink-500/10 border border-pink-500/20 flex items-center justify-center text-sm flex-shrink-0">
                    {e.channel === 'NFC' ? '📱' : e.channel === 'QR' ? '▦' : '◎'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-[#4A4A50]">{e.event_type}</span>
                      <span className="text-xs text-pink-400">{e.channel}</span>
                      {e.campaign_name && (
                        <span className="text-xs text-[#7B5BF2]">{e.campaign_name}</span>
                      )}
                    </div>
                    <div className="text-xs text-[#A0A0A8]">
                      {e.product_name} · {e.serial_number}
                    </div>
                  </div>
                  <span className="text-xs text-[#A0A0A8] flex-shrink-0">
                    {new Date(e.created_at).toLocaleString('es-AR', {
                      day: '2-digit', month: '2-digit',
                      hour: '2-digit', minute: '2-digit'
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
