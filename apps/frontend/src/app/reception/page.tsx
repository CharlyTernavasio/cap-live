'use client'
import { useEffect, useState } from 'react'
import { receptionApi } from '@/lib/api'
import { useToast } from '@/components/ui/Toast'
import Link from 'next/link'
import { CreateReceptionModal } from '@/components/features/CreateReceptionModal'
import { ExportButton } from '@/components/ui/ExportButton'

const statusColor: Record<string, string> = {
  DRAFT:       'text-[#808085] bg-[#F4F7FC]',
  IN_PROGRESS: 'text-yellow-400 bg-yellow-500/10',
  COMPLETED:   'text-emerald-400 bg-emerald-500/10',
  CANCELLED:   'text-red-400 bg-red-500/10',
}

const RECEPTION_COLUMNS = [
  { key: 'order_number',   label: 'Orden' },
  { key: 'supplier',       label: 'Proveedor' },
  { key: 'location_name',  label: 'Destino' },
  { key: 'status',         label: 'Estado' },
  { key: 'expected_count', label: 'Esperados' },
  { key: 'received_count', label: 'Recibidos' },
  { key: 'created_at',     label: 'Fecha' },
]

export default function ReceptionPage() {
  const toast = useToast()
  const [orders, setOrders]         = useState<any[]>([])
  const [loading, setLoading]       = useState(true)
  const [showCreate, setShowCreate] = useState(false)

  useEffect(() => {
    receptionApi.list().then(o => { setOrders(o); setLoading(false) })
  }, [])

  const exportData = orders.map(o => ({
    ...o,
    created_at: new Date(o.created_at).toLocaleDateString('es-AR'),
  }))

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-[#2F2E2E]">Recepción de mercadería</h1>
          <p className="text-sm text-[#808085] mt-1">Entrada de stock con escaneo RFID / NFC</p>
        </div>
        <div className="flex gap-2">
          <ExportButton
            data={exportData}
            columns={RECEPTION_COLUMNS}
            filename={`recepciones-${new Date().toISOString().split('T')[0]}.csv`}
          />
          <button onClick={() => setShowCreate(true)}
            className="bg-[#7B5BF2] hover:bg-[#7B5BF2] text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            + Nueva recepción
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-[#A0A0A8] text-sm">Cargando...</div>
      ) : orders.length === 0 ? (
        <div className="text-center py-16 text-[#A0A0A8] text-sm">
          Sin recepciones. Creá la primera para empezar a recibir mercadería.
        </div>
      ) : (
        <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#D8E2F0]">
                <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Orden</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Proveedor</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Ubicación destino</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Progreso</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Estado</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Fecha</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {orders.map((o: any) => {
                const pct = o.expected_count > 0
                  ? Math.round((o.received_count / o.expected_count) * 100) : 0
                return (
                  <tr key={o.id} className="border-b border-[#E2EAF4] hover:bg-[#F4F7FC]/50 transition-colors">
                    <td className="px-5 py-3">
                      <span className="text-sm font-mono text-[#7B5BF2]">{o.order_number}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-sm text-[#4A4A50]">{o.supplier ?? '—'}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs text-[#808085]">{o.location_name ?? '—'}</span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-20 h-1.5 bg-[#F4F7FC] rounded-full overflow-hidden">
                          <div className="h-full bg-[#7B5BF2] rounded-full"
                            style={{ width: `${Math.min(pct, 100)}%` }} />
                        </div>
                        <span className="text-xs text-[#808085]">
                          {o.received_count}/{o.expected_count}
                        </span>
                      </div>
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
                      <Link href={`/reception/${o.id}`}
                        className="text-xs text-[#7B5BF2] hover:text-[#9B7BFF] transition-colors">
                        {o.status === 'DRAFT' || o.status === 'IN_PROGRESS' ? 'Recibir →' : 'Ver →'}
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <CreateReceptionModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={o => {
          setOrders(prev => [o, ...prev])
          setShowCreate(false)
        }}
      />
    </div>
  )
}
