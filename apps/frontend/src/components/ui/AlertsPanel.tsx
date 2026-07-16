'use client'
import { useAlerts } from '@/hooks/useAlerts'
import Link from 'next/link'

export function AlertsPanel() {
  const { alerts, loading } = useAlerts()

  if (loading || !alerts || alerts.totalAlerts === 0) return null

  return (
    <div className="bg-white border border-red-500/20 rounded-xl overflow-hidden">
      <div className="flex items-center gap-2 px-5 py-3 border-b border-red-500/20 bg-red-500/5">
        <span>🔔</span>
        <span className="text-sm font-medium text-red-400">
          {alerts.totalAlerts} alerta{alerts.totalAlerts > 1 ? 's' : ''} activa{alerts.totalAlerts > 1 ? 's' : ''}
        </span>
      </div>

      <div className="divide-y divide-gray-800/50">

        {/* Stock bajo */}
        {alerts.lowStock.length > 0 && (
          <div className="p-4">
            <div className="text-xs font-medium text-[#808085] mb-3 uppercase tracking-wide">
              Stock bajo — {alerts.lowStock.length} producto{alerts.lowStock.length > 1 ? 's' : ''}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {alerts.lowStock.map((p: any) => (
                <Link key={p.id} href={`/products/${p.id}`}
                  className="flex items-center justify-between bg-red-500/5 border border-red-500/20 rounded-lg px-3 py-2 hover:bg-red-500/10 transition-colors">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#4A4A50] truncate">{p.name}</div>
                    <div className="text-xs text-[#A0A0A8] font-mono">{p.sku}</div>
                  </div>
                  <div className="text-right flex-shrink-0 ml-2">
                    <div className="text-sm font-semibold text-red-400">{p.stock_count}</div>
                    <div className="text-xs text-[#A0A0A8]">/ {p.min_stock} mín</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Dañados */}
        {alerts.recentDamaged.length > 0 && (
          <div className="p-4">
            <div className="text-xs font-medium text-[#808085] mb-3 uppercase tracking-wide">
              Assets dañados — {alerts.recentDamaged.length}
            </div>
            <div className="space-y-1.5">
              {alerts.recentDamaged.map((a: any) => (
                <Link key={a.id} href={`/assets/${a.id}`}
                  className="flex items-center justify-between bg-orange-500/5 border border-orange-500/20 rounded-lg px-3 py-2 hover:bg-orange-500/10 transition-colors">
                  <div>
                    <span className="text-xs font-mono text-orange-400">{a.serial_number}</span>
                    <span className="text-xs text-[#A0A0A8] ml-2">{a.product_name}</span>
                  </div>
                  <span className="text-xs text-[#A0A0A8]">
                    {new Date(a.updated_at).toLocaleDateString('es-AR')}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Recepciones estancadas */}
        {alerts.stalledReceptions.length > 0 && (
          <div className="p-4">
            <div className="text-xs font-medium text-[#808085] mb-3 uppercase tracking-wide">
              Recepciones sin completar (+24hs)
            </div>
            <div className="space-y-1.5">
              {alerts.stalledReceptions.map((r: any) => (
                <Link key={r.order_number} href="/reception"
                  className="flex items-center justify-between bg-yellow-500/5 border border-yellow-500/20 rounded-lg px-3 py-2 hover:bg-yellow-500/10 transition-colors">
                  <span className="text-xs font-mono text-yellow-400">{r.order_number}</span>
                  <span className="text-xs text-[#A0A0A8]">{r.received_count}/{r.expected_count} unidades</span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Órdenes estancadas */}
        {alerts.stalledOrders.length > 0 && (
          <div className="p-4">
            <div className="text-xs font-medium text-[#808085] mb-3 uppercase tracking-wide">
              Órdenes en borrador (+48hs)
            </div>
            <div className="space-y-1.5">
              {alerts.stalledOrders.map((o: any) => (
                <Link key={o.order_number} href="/orders"
                  className="flex items-center justify-between bg-[#F4F7FC] border border-[#D8E2F0] rounded-lg px-3 py-2 hover:bg-[#F4F7FC] transition-colors">
                  <span className="text-xs font-mono text-[#808085]">{o.order_number}</span>
                  <span className="text-xs text-[#A0A0A8]">
                    $ {Number(o.total_amount).toLocaleString('es-AR', { minimumFractionDigits: 0 })}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
