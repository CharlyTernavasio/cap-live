'use client'
import { useEffect, useState } from 'react'
import { dashboardApi } from '@/lib/api'
import Link from 'next/link'
import { AlertsPanel } from '@/components/ui/AlertsPanel'
import { useToast } from '@/components/ui/Toast'
import { useTranslations } from 'next-intl'

const statusColor: Record<string, string> = {
  IN_STOCK:  'bg-emerald-500',
  SOLD:      'bg-blue-500',
  ASSIGNED:  'bg-violet-500',
  CREATED:   'bg-gray-600',
  ACTIVE:    'bg-cyan-500',
  LOST:      'bg-red-500',
  DAMAGED:   'bg-orange-500',
  RETIRED:   'bg-[#E2EAF4]',
}

const statusLabel: Record<string, string> = {
  IN_STOCK: 'En stock', SOLD: 'Vendidos', ASSIGNED: 'Asignados',
  CREATED: 'Creados', ACTIVE: 'Activos', LOST: 'Perdidos',
  DAMAGED: 'Dañados', RETIRED: 'Retirados',
}

const verticalColor: Record<string, string> = {
  retail:      'text-blue-400',
  sports:      'text-emerald-400',
  events:      'text-pink-400',
  pharma:      'text-cyan-400',
  luxury:      'text-yellow-400',
  logistics:   'text-orange-400',
  credentials: 'text-violet-400',
  collectibles:'text-rose-400',
}

const channelColor: Record<string, string> = {
  RETAIL:    'text-pink-400',
  WHOLESALE: 'text-violet-400',
  ONLINE:    'text-cyan-400',
  INTERNAL:  'text-[#808085]',
}

const orderStatusColor: Record<string, string> = {
  DRAFT:      'text-[#808085]',
  CONFIRMED:  'text-blue-400',
  PROCESSING: 'text-yellow-400',
  SHIPPED:    'text-[#7B5BF2]',
  DELIVERED:  'text-emerald-400',
  CANCELLED:  'text-red-400',
}

export default function DashboardPage() {
  const t       = useTranslations('dashboard')
  const toast   = useToast()
  const [metrics, setMetrics] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const pending = sessionStorage.getItem('pending_alerts')
    if (pending) {
      toast.warning(`${pending} alerta${parseInt(pending) > 1 ? 's' : ''} activa${parseInt(pending) > 1 ? 's' : ''}`, 'Revisá el panel de alertas')
      sessionStorage.removeItem('pending_alerts')
    }
    dashboardApi.metrics()
      .then(m => { setMetrics(m); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="text-[#A0A0A8] text-sm">{t('loadingMetrics')}</div>
    </div>
  )

  if (!metrics) return (
    <div className="flex items-center justify-center h-full">
      <div className="text-[#A0A0A8] text-sm">Error al cargar métricas</div>
    </div>
  )

  const { totals, stockValue, assetsByStatus, assetsByVertical,
    recentOrders, recentActivity, engagementTotals, topProducts, recentReceptions } = metrics

  const totalAssets = assetsByStatus.reduce((sum: number, s: any) => sum + s.count, 0)

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">

      <AlertsPanel />

      <div>
        <h1 className="text-2xl font-semibold text-[#2F2E2E]">{t('title')}</h1>
        <p className="text-sm text-[#808085] mt-1">{t('subtitle')}</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: t('totalProducts'), value: totals.total_products, sub: t('registered'),    color: 'text-[#7B5BF2]', href: '/products' },
          { label: t('totalAssets'),   value: totals.total_assets,   sub: t('physicalUnits'), color: 'text-[#2F2E2E]',   href: '/assets'   },
          { label: t('inStock'),       value: totals.in_stock,        sub: t('available'),     color: 'text-emerald-400',href: '/stock'    },
          { label: t('sold'),          value: totals.sold,            sub: t('units'),         color: 'text-blue-400',   href: '/orders'   },
        ].map(k => (
          <Link key={k.label} href={k.href}
            className="bg-white border border-[#D8E2F0] rounded-xl p-5 hover:border-[#D8E2F0] transition-colors">
            <div className={`text-3xl font-semibold ${k.color}`}>{k.value}</div>
            <div className="text-sm text-[#808085] mt-1">{k.label}</div>
            <div className="text-xs text-[#A0A0A8]">{k.sub}</div>
          </Link>
        ))}
      </div>

      {/* Stock value + engagement + parties */}
      <div className="grid grid-cols-3 gap-4">
        {stockValue?.total_cost_value > 0 && (
          <div className="bg-white border border-[#D8E2F0] rounded-xl p-5">
            <div className="text-xs font-medium text-[#808085] mb-3">{t('stockValue')}</div>
            <div className="text-2xl font-semibold text-[#7B5BF2]">
              $ {Number(stockValue.total_cost_value).toLocaleString('es-AR', { minimumFractionDigits: 0 })}
            </div>
            <div className="text-xs text-[#A0A0A8] mt-1">{t('atCost')}</div>
            {stockValue.total_sale_value > 0 && (
              <div className="text-sm text-emerald-400 mt-2">
                $ {Number(stockValue.total_sale_value).toLocaleString('es-AR', { minimumFractionDigits: 0 })}
                <span className="text-xs text-[#A0A0A8] ml-1">{t('atSalePrice')}</span>
              </div>
            )}
          </div>
        )}

        <div className="bg-white border border-[#D8E2F0] rounded-xl p-5">
          <div className="text-xs font-medium text-[#808085] mb-3">{t('engagement')}</div>
          <div className="text-2xl font-semibold text-pink-400">{engagementTotals?.total_events ?? 0}</div>
          <div className="text-xs text-[#A0A0A8] mt-1">{t('totalInteractions')}</div>
          <div className="flex gap-4 mt-3">
            <div>
              <div className="text-sm font-medium text-[#4A4A50]">{engagementTotals?.unique_assets ?? 0}</div>
              <div className="text-xs text-[#A0A0A8]">{t('uniqueAssets')}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-[#4A4A50]">{engagementTotals?.unique_parties ?? 0}</div>
              <div className="text-xs text-[#A0A0A8]">{t('people')}</div>
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#D8E2F0] rounded-xl p-5">
          <div className="text-xs font-medium text-[#808085] mb-3">{t('registeredClients')}</div>
          <div className="text-2xl font-semibold text-[#2F2E2E]">{totals.total_parties}</div>
          <div className="text-xs text-[#A0A0A8] mt-1">{t('partiesInSystem')}</div>
          <div className="flex gap-4 mt-3">
            <div>
              <div className="text-sm font-medium text-[#4A4A50]">{totals.assigned}</div>
              <div className="text-xs text-[#A0A0A8]">{t('assigned')}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-[#4A4A50]">{totals.damaged}</div>
              <div className="text-xs text-[#A0A0A8]">{t('damaged')}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Assets por estado */}
        <div className="bg-white border border-[#D8E2F0] rounded-xl p-5">
          <div className="text-xs font-medium text-[#808085] mb-4">{t('assetsByStatus')}</div>
          <div className="flex h-4 rounded-full overflow-hidden mb-4 gap-0.5">
            {assetsByStatus.map((s: any) => {
              const pct = totalAssets > 0 ? (s.count / totalAssets) * 100 : 0
              return pct > 0 ? (
                <div key={s.status}
                  className={`${statusColor[s.status] ?? 'bg-gray-600'} transition-all`}
                  style={{ width: `${pct}%` }} title={`${s.status}: ${s.count}`} />
              ) : null
            })}
          </div>
          <div className="space-y-2">
            {assetsByStatus.map((s: any) => {
              const pct = totalAssets > 0 ? Math.round((s.count / totalAssets) * 100) : 0
              return (
                <div key={s.status} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-2.5 h-2.5 rounded-full ${statusColor[s.status] ?? 'bg-gray-600'}`} />
                    <span className="text-xs text-[#808085]">{statusLabel[s.status] ?? s.status}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[#4A4A50] font-medium">{s.count}</span>
                    <span className="text-xs text-[#A0A0A8] w-8 text-right">{pct}%</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Assets por vertical */}
        <div className="bg-white border border-[#D8E2F0] rounded-xl p-5">
          <div className="text-xs font-medium text-[#808085] mb-4">{t('assetsByVertical')}</div>
          <div className="space-y-3">
            {assetsByVertical.map((v: any) => {
              const pct = totalAssets > 0 ? Math.round((v.count / totalAssets) * 100) : 0
              return (
                <div key={v.vertical}>
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-xs font-medium capitalize ${verticalColor[v.vertical] ?? 'text-[#808085]'}`}>
                      {v.vertical}
                    </span>
                    <span className="text-xs text-[#808085]">{v.count} ({pct}%)</span>
                  </div>
                  <div className="h-1.5 bg-[#F4F7FC] rounded-full overflow-hidden">
                    <div className="h-full bg-[#7B5BF2] rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
            {assetsByVertical.length === 0 && <div className="text-xs text-[#A0A0A8]">Sin datos</div>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Top productos */}
        <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-[#D8E2F0]">
            <span className="text-sm font-medium text-[#4A4A50]">{t('topProducts')}</span>
            <Link href="/products" className="text-xs text-[#7B5BF2] hover:text-[#9B7BFF]">{t('viewAll')}</Link>
          </div>
          <div className="divide-y divide-gray-800/50">
            {topProducts.map((p: any) => (
              <div key={p.sku} className="flex items-center justify-between px-5 py-3">
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-[#4A4A50] truncate">{p.name}</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-[#A0A0A8] font-mono">{p.sku}</span>
                    <span className={`text-xs ${verticalColor[p.vertical] ?? 'text-[#A0A0A8]'}`}>{p.vertical}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0 ml-3">
                  <div className="text-right">
                    <div className="text-xs text-emerald-400">{p.in_stock} stock</div>
                    <div className="text-xs text-[#A0A0A8]">{p.sold} vendidos</div>
                  </div>
                  {p.min_stock > 0 && p.in_stock <= p.min_stock && (
                    <span className="text-xs text-red-400">⚠</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Órdenes recientes */}
        <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-[#D8E2F0]">
            <span className="text-sm font-medium text-[#4A4A50]">{t('recentOrders')}</span>
            <Link href="/orders" className="text-xs text-[#7B5BF2] hover:text-[#9B7BFF]">{t('viewAllOrders')}</Link>
          </div>
          {recentOrders.length === 0 ? (
            <div className="text-center py-8 text-[#A0A0A8] text-xs">{t('noOrders')}</div>
          ) : (
            <div className="divide-y divide-gray-800/50">
              {recentOrders.map((o: any) => (
                <div key={o.order_number} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-mono text-[#7B5BF2]">{o.order_number}</span>
                      <span className={`text-xs ${channelColor[o.channel] ?? 'text-[#808085]'}`}>{o.channel}</span>
                    </div>
                    <div className="text-xs text-[#A0A0A8] mt-0.5">{o.party_name ?? '—'}</div>
                  </div>
                  <div className="text-right">
                    <div className={`text-xs font-medium ${orderStatusColor[o.status] ?? 'text-[#808085]'}`}>{o.status}</div>
                    <div className="text-xs text-[#808085]">$ {Number(o.total_amount).toLocaleString('es-AR', { minimumFractionDigits: 0 })}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Actividad RFID 7 días */}
        <div className="bg-white border border-[#D8E2F0] rounded-xl p-5">
          <div className="text-xs font-medium text-[#808085] mb-4">{t('rfidActivity')}</div>
          {recentActivity.length === 0 ? (
            <div className="text-xs text-[#A0A0A8] text-center py-4">{t('noActivity')}</div>
          ) : (
            <div className="space-y-2">
              {recentActivity.map((d: any) => {
                const maxReads = Math.max(...recentActivity.map((x: any) => x.reads))
                const pct = maxReads > 0 ? Math.round((d.reads / maxReads) * 100) : 0
                return (
                  <div key={d.date}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-[#A0A0A8]">
                        {new Date(d.date).toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' })}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-[#7B5BF2]">{d.reads} {t('reads')}</span>
                        <span className="text-xs text-[#A0A0A8]">{d.unique_assets} assets</span>
                      </div>
                    </div>
                    <div className="h-1.5 bg-[#F4F7FC] rounded-full overflow-hidden">
                      <div className="h-full bg-[#7B5BF2] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Recepciones recientes */}
        <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-[#D8E2F0]">
            <span className="text-sm font-medium text-[#4A4A50]">{t('recentReceptions')}</span>
            <Link href="/reception" className="text-xs text-[#7B5BF2] hover:text-[#9B7BFF]">{t('viewAllReceptions')}</Link>
          </div>
          {recentReceptions.length === 0 ? (
            <div className="text-center py-8 text-[#A0A0A8] text-xs">{t('noReceptions')}</div>
          ) : (
            <div className="divide-y divide-gray-800/50">
              {recentReceptions.map((r: any) => {
                const pct = r.expected_count > 0
                  ? Math.min(Math.round((r.received_count / r.expected_count) * 100), 100) : 0
                return (
                  <div key={r.order_number} className="px-5 py-3">
                    <div className="flex items-center justify-between mb-1">
                      <div>
                        <span className="text-sm font-mono text-[#7B5BF2]">{r.order_number}</span>
                        {r.supplier && <span className="text-xs text-[#A0A0A8] ml-2">{r.supplier}</span>}
                      </div>
                      <span className={`text-xs font-medium ${
                        r.status === 'COMPLETED'   ? 'text-emerald-400' :
                        r.status === 'IN_PROGRESS' ? 'text-yellow-400'  :
                        r.status === 'CANCELLED'   ? 'text-red-400'     : 'text-[#808085]'
                      }`}>{r.status}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1 bg-[#F4F7FC] rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-xs text-[#A0A0A8] flex-shrink-0">{r.received_count}/{r.expected_count}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
