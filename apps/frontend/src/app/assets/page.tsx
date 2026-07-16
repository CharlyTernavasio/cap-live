'use client'
import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { api } from '@/lib/api'
import Link from 'next/link'
import { CreateAssetModal } from '@/components/features/CreateAssetModal'
import { useAuth } from '@/hooks/useAuth'
import { canAccess } from '@/lib/auth'
import { useToast } from '@/components/ui/Toast'
import { ExportButton } from '@/components/ui/ExportButton'
import { useTranslations } from 'next-intl'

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

const ASSET_COLUMNS = [
  { key: 'serial_number', label: 'Serial'    },
  { key: 'product_name',  label: 'Producto'  },
  { key: 'product_sku',   label: 'SKU'       },
  { key: 'status',        label: 'Estado'    },
  { key: 'location_name', label: 'Ubicación' },
]

const STATUSES = ['CREATED','IN_STOCK','ASSIGNED','SOLD','ACTIVE','LOST','DAMAGED','RETIRED']

export default function AssetsPage() {
  const t        = useTranslations('assets')
  const tCommon  = useTranslations('common')
  const router   = useRouter()
  const params   = useSearchParams()
  const { user } = useAuth()
  const toast    = useToast()

  const [assets, setAssets]       = useState<any[]>([])
  const [loading, setLoading]     = useState(true)
  const [filter, setFilter]       = useState('')
  const [status, setStatus]       = useState('')
  const [showCreate, setShowCreate] = useState(false)

  const productId = params.get('productId') ?? undefined
  const canCreate = user && canAccess(user.role, 'inventory')

  function loadAssets() {
    api.assets.list({ productId: productId || undefined, status: status || undefined })
      .then(a => { setAssets(a); setLoading(false) })
  }

  useEffect(() => { loadAssets() }, [productId, status])

  const filtered = assets.filter(a =>
    !filter ||
    (a.serial_number ?? '').toLowerCase().includes(filter.toLowerCase()) ||
    (a.product_name  ?? '').toLowerCase().includes(filter.toLowerCase()) ||
    (a.product_sku   ?? '').toLowerCase().includes(filter.toLowerCase())
  )

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-[#2F2E2E]">{t('title')}</h1>
          <p className="text-sm text-[#808085] mt-1">{t('subtitle', { count: assets.length })}</p>
        </div>
        <div className="flex gap-2">
          <ExportButton data={filtered} columns={ASSET_COLUMNS}
            filename={`assets-${new Date().toISOString().split('T')[0]}.csv`} />
          {canCreate && (
            <button onClick={() => setShowCreate(true)}
              className="bg-[#7B5BF2] hover:bg-[#7B5BF2] text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
              {t('create')}
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-3 mb-6">
        <input type="text" placeholder={t('search')}
          value={filter} onChange={e => setFilter(e.target.value)}
          className="flex-1 max-w-sm bg-white border border-[#D8E2F0] rounded-lg px-4 py-2 text-sm text-[#2F2E2E] placeholder-gray-600 focus:outline-none focus:border-gray-600" />
        <select value={status} onChange={e => setStatus(e.target.value)}
          className="bg-white border border-[#D8E2F0] rounded-lg px-3 py-2 text-sm text-[#808085] focus:outline-none">
          <option value="">{t('allStatuses')}</option>
          {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="text-[#A0A0A8] text-sm">{tCommon('loading')}</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-[#A0A0A8] text-sm">{t('noAssets')}</div>
      ) : (
        <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#D8E2F0]">
                <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">{t('serial')}</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">{t('product')}</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">{t('status')}</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">{t('location')}</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">{t('identifiers')}</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((a: any) => (
                <tr key={a.id} className="border-b border-[#E2EAF4] hover:bg-[#F4F7FC]/50 transition-colors">
                  <td className="px-5 py-3">
                    <span className="text-sm font-mono text-[#7B5BF2]">
                      {a.serial_number ?? a.id.substring(0, 8)}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <div className="text-sm text-[#4A4A50]">{a.product_name}</div>
                    <div className="text-xs text-[#A0A0A8] font-mono">{a.product_sku}</div>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded ${statusColor[a.status] ?? ''}`}>
                      {a.status}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <span className="text-xs text-[#808085]">{a.location_name ?? '—'}</span>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex flex-wrap gap-1">
                      {(a.identifiers ?? []).slice(0, 2).map((id: any, i: number) => (
                        <span key={i} className="text-xs bg-[#F4F7FC] text-[#808085] px-1.5 py-0.5 rounded font-mono">
                          {id.identifier_type}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <Link href={`/assets/${a.id}`}
                      className="text-xs text-[#7B5BF2] hover:text-[#9B7BFF] transition-colors">
                      {tCommon('view')}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <CreateAssetModal open={showCreate} onClose={() => setShowCreate(false)}
        productId={productId}
        onCreated={a => { setAssets(prev => [a, ...prev]); setShowCreate(false); toast.success('Asset creado', a.serial_number) }} />
    </div>
  )
}
