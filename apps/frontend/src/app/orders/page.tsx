'use client'
import { useEffect, useState } from 'react'
import { ordersApi } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
import { canAccess } from '@/lib/auth'
import Link from 'next/link'
import { CreateOrderModal } from '@/components/features/CreateOrderModal'
import { useToast } from '@/components/ui/Toast'
import { ExportButton } from '@/components/ui/ExportButton'

const statusColor: Record<string, string> = {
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

const ORDER_COLUMNS = [
  { key: 'order_number',  label: 'Nro. Orden' },
  { key: 'channel',       label: 'Canal' },
  { key: 'status',        label: 'Estado' },
  { key: 'invoice_type',  label: 'Tipo comprobante' },
  { key: 'party_name',    label: 'Cliente' },
  { key: 'legal_name',    label: 'Razón social' },
  { key: 'tax_id',        label: 'CUIT' },
  { key: 'net_amount',    label: 'Neto $' },
  { key: 'tax_amount',    label: 'IVA $' },
  { key: 'total_amount',  label: 'Total $' },
  { key: 'asset_count',   label: 'Assets' },
  { key: 'location_name', label: 'Ubicación' },
  { key: 'created_at',    label: 'Fecha' },
]

export default function OrdersPage() {
  const { user }  = useAuth()
  const toast     = useToast()
  const [orders, setOrders]         = useState<any[]>([])
  const [loading, setLoading]       = useState(true)
  const [channel, setChannel]       = useState('')
  const [status, setStatus]         = useState('')
  const [showCreate, setShowCreate] = useState(false)

  const canWrite = user && canAccess(user.role, 'inventory')

  function loadOrders() {
    ordersApi.list(channel || undefined, status || undefined)
      .then(o => { setOrders(o); setLoading(false) })
  }

  useEffect(() => { loadOrders() }, [channel, status])

  // Formatear datos para export
  const exportData = orders.map(o => ({
    ...o,
    created_at:   new Date(o.created_at).toLocaleDateString('es-AR'),
    net_amount:   Number(o.net_amount).toFixed(2),
    tax_amount:   Number(o.tax_amount).toFixed(2),
    total_amount: Number(o.total_amount).toFixed(2),
  }))

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-[#2F2E2E]">Órdenes de venta</h1>
          <p className="text-sm text-[#808085] mt-1">{orders.length} órdenes</p>
        </div>
        <div className="flex gap-2">
          <ExportButton
            data={exportData}
            columns={ORDER_COLUMNS}
            filename={`ordenes-${new Date().toISOString().split('T')[0]}.csv`}
            label="Exportar CSV"
          />
          {canWrite && (
            <button onClick={() => setShowCreate(true)}
              className="bg-[#7B5BF2] hover:bg-[#7B5BF2] text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
              + Nueva orden
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-3 mb-6">
        <select value={channel} onChange={e => setChannel(e.target.value)}
          className="bg-white border border-[#D8E2F0] rounded-lg px-3 py-2 text-sm text-[#808085] focus:outline-none">
          <option value="">Todos los canales</option>
          <option value="RETAIL">Retail</option>
          <option value="WHOLESALE">Mayorista</option>
          <option value="ONLINE">Online</option>
          <option value="INTERNAL">Interno</option>
        </select>
        <select value={status} onChange={e => setStatus(e.target.value)}
          className="bg-white border border-[#D8E2F0] rounded-lg px-3 py-2 text-sm text-[#808085] focus:outline-none">
          <option value="">Todos los estados</option>
          {['DRAFT','CONFIRMED','PROCESSING','SHIPPED','DELIVERED','CANCELLED'].map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="text-[#A0A0A8] text-sm">Cargando...</div>
      ) : orders.length === 0 ? (
        <div className="text-center py-16 text-[#A0A0A8] text-sm">Sin órdenes.</div>
      ) : (
        <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#D8E2F0]">
                <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Orden</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Cliente</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Canal</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Comprobante</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Total</th>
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
                    <div className="text-xs text-[#A0A0A8]">{o.asset_count} assets</div>
                  </td>
                  <td className="px-5 py-3">
                    <div className="text-sm text-[#4A4A50]">{o.party_name ?? '—'}</div>
                    {o.legal_name && <div className="text-xs text-[#A0A0A8]">{o.legal_name}</div>}
                    {o.tax_id && <div className="text-xs text-[#A0A0A8] font-mono">{o.tax_id}</div>}
                  </td>
                  <td className="px-5 py-3">
                    <span className={`text-xs font-medium ${channelColor[o.channel] ?? 'text-[#808085]'}`}>
                      {o.channel}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <span className="text-xs text-[#808085]">Fact. {o.invoice_type}</span>
                  </td>
                  <td className="px-5 py-3">
                    <div className="text-sm text-[#4A4A50]">
                      $ {Number(o.total_amount).toLocaleString('es-AR')}
                    </div>
                    {o.tax_amount > 0 && (
                      <div className="text-xs text-[#A0A0A8]">IVA: $ {Number(o.tax_amount).toLocaleString('es-AR')}</div>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded ${statusColor[o.status] ?? ''}`}>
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
                      className="text-xs text-[#7B5BF2] hover:text-[#9B7BFF] transition-colors">
                      Ver →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <CreateOrderModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={o => { setOrders(prev => [o, ...prev]); setShowCreate(false); toast.success('Orden creada', o.order_number) }}
      />
    </div>
  )
}
