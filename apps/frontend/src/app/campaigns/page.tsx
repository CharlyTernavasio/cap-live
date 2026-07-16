'use client'
import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { api } from '@/lib/api'
import { CreateCampaignModal } from '@/components/features/CreateCampaignModal'
import { useAuth } from '@/hooks/useAuth'
import { canAccess } from '@/lib/auth'

const typeColor: Record<string, string> = {
  CONCERT:          'text-pink-400 bg-pink-500/10',
  SPORT_EVENT:      'text-emerald-400 bg-emerald-500/10',
  RACE:             'text-orange-400 bg-orange-500/10',
  RETAIL_DROP:      'text-blue-400 bg-blue-500/10',
  BRAND_ACTIVATION: 'text-violet-400 bg-violet-500/10',
  LOYALTY_PROGRAM:  'text-yellow-400 bg-yellow-500/10',
  PRODUCT_LAUNCH:   'text-cyan-400 bg-cyan-500/10',
}

export default function CampaignsPage() {
  const t        = useTranslations('campaigns')
  const { user } = useAuth()
  const [campaigns, setCampaigns]   = useState<any[]>([])
  const [selected, setSelected]     = useState<any>(null)
  const [detail, setDetail]         = useState<any>(null)
  const [showCreate, setShowCreate] = useState(false)

  const canCreate = user && canAccess(user.role, 'campaigns.write')

  useEffect(() => {
    api.campaigns.list().then(c => {
      setCampaigns(c)
      if (c.length) selectCampaign(c[0])
    })
  }, [])

  async function selectCampaign(c: any) {
    setSelected(c)
    const d = await api.campaigns.get(c.id)
    setDetail(d)
  }

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-[#2F2E2E]">{t('title')}</h1>
          <p className="text-sm text-[#808085] mt-1">{t('subtitle')}</p>
        </div>
        {canCreate && (
          <button onClick={() => setShowCreate(true)}
            className="bg-[#7B5BF2] hover:bg-[#7B5BF2] text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            + Crear campaña
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="space-y-3">
          {campaigns.map(c => (
            <button key={c.id} onClick={() => selectCampaign(c)}
              className={`w-full text-left bg-white border rounded-xl p-4 transition-colors ${
                selected?.id === c.id ? 'border-indigo-500/50' : 'border-[#D8E2F0] hover:border-[#D8E2F0]'
              }`}>
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${typeColor[c.campaign_type] ?? 'text-[#808085] bg-[#F4F7FC]'}`}>
                {c.campaign_type}
              </span>
              <div className="text-sm font-medium text-[#2F2E2E] mt-2">{c.name}</div>
              <div className="flex items-center justify-between mt-2">
                <div className="flex gap-3">
                  <span className="text-xs text-[#A0A0A8]">{t('assetCount', { count: c.asset_count })}</span>
                  <span className="text-xs text-[#A0A0A8]">{t('interactions', { count: c.engagement_count })}</span>
                </div>
                <Link href={`/campaigns/${c.id}`} onClick={e => e.stopPropagation()}
                  className="text-xs text-[#7B5BF2] hover:text-[#6A4AE0] transition-colors">
                  Ver →
                </Link>
              </div>
            </button>
          ))}
          {campaigns.length === 0 && (
            <div className="text-center py-8 text-[#A0A0A8] text-sm">Sin campañas</div>
          )}
        </div>

        <div className="col-span-2">
          {detail ? (
            <div className="bg-white border border-[#D8E2F0] rounded-xl p-6">
              <div className="flex items-center gap-3 mb-5">
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${typeColor[detail.campaign_type] ?? ''}`}>
                  {detail.campaign_type}
                </span>
                <h2 className="text-lg font-semibold text-[#2F2E2E]">{detail.name}</h2>
              </div>
              {detail.description && <p className="text-sm text-[#808085] mb-5">{detail.description}</p>}
              {detail.start_date && (
                <div className="flex gap-6 mb-5 text-sm">
                  <div>
                    <div className="text-xs text-[#A0A0A8] mb-0.5">{t('start')}</div>
                    <div className="text-[#4A4A50]">{new Date(detail.start_date).toLocaleString('es-AR')}</div>
                  </div>
                  {detail.end_date && (
                    <div>
                      <div className="text-xs text-[#A0A0A8] mb-0.5">{t('end')}</div>
                      <div className="text-[#4A4A50]">{new Date(detail.end_date).toLocaleString('es-AR')}</div>
                    </div>
                  )}
                </div>
              )}
              {detail.rewards?.length > 0 && (
                <div className="mb-5">
                  <div className="text-xs font-medium text-[#808085] mb-3">{t('rewards')}</div>
                  <div className="space-y-2">
                    {detail.rewards.map((r: any) => (
                      <div key={r.id} className="flex items-center gap-3 bg-[#F4F7FC] rounded-lg px-3 py-2">
                        <span className="text-xs font-medium text-[#7B5BF2] bg-[#7B5BF2]/10 px-2 py-0.5 rounded">{r.reward_type}</span>
                        <div>
                          <div className="text-sm text-[#4A4A50]">{r.name}</div>
                          <div className="text-xs text-[#A0A0A8]">{r.description}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {detail.assets?.length > 0 && (
                <div>
                  <div className="text-xs font-medium text-[#808085] mb-3">{t('assets', { count: detail.assets.length })}</div>
                  <div className="grid grid-cols-2 gap-2">
                    {detail.assets.slice(0, 6).map((a: any) => (
                      <div key={a.id} className="flex items-center justify-between bg-[#F4F7FC] rounded-lg px-3 py-2">
                        <div>
                          <div className="text-xs font-mono text-[#808085]">{a.serial_number}</div>
                          <div className="text-xs text-[#A0A0A8]">{a.product_name}</div>
                        </div>
                        <span className="text-xs text-[#7B5BF2]">{a.role}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-center h-48 text-[#A0A0A8] text-sm">
              {t('selectCampaign')}
            </div>
          )}
        </div>
      </div>

      <CreateCampaignModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={c => { setCampaigns(prev => [c, ...prev]); setShowCreate(false) }}
      />
    </div>
  )
}
