'use client'
import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { api } from '@/lib/api'

export default function EngagementPage() {
  const t = useTranslations('engagement')
  const tCommon = useTranslations('common')
  const [events, setEvents]     = useState<any[]>([])
  const [tapValue, setTapValue] = useState('')
  const [channel, setChannel]   = useState('NFC')
  const [result, setResult]     = useState<any>(null)
  const [loading, setLoading]   = useState(true)
  const [tapping, setTapping]   = useState(false)

  useEffect(() => {
    api.engagement.events(20).then(e => { setEvents(e); setLoading(false) })
  }, [])

  async function handleTap() {
    if (!tapValue.trim()) return
    setTapping(true)
    setResult(null)
    try {
      const r = await api.engagement.tap({ identifierValue: tapValue.trim(), channel })
      setResult(r)
      const updated = await api.engagement.events(20)
      setEvents(updated)
    } catch {
      setResult({ error: 'Identifier not found' })
    }
    setTapping(false)
  }

  const channelColor: Record<string, string> = {
    NFC: 'text-cyan-400', QR: 'text-yellow-400', RFID: 'text-[#7B5BF2]',
    WEB: 'text-blue-400', MANUAL: 'text-[#808085]',
  }

  const rewardIcon: Record<string, string> = {
    BADGE: '🏅', CONTENT: '🎬', CERTIFICATE: '📜',
    DISCOUNT: '🏷️', POINTS: '⭐', ACCESS: '🔑', COLLECTIBLE: '💎',
  }

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-[#2F2E2E]">{t('title')}</h1>
        <p className="text-sm text-[#808085] mt-1">{t('subtitle')}</p>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div>
          <div className="bg-white border border-[#D8E2F0] rounded-xl p-6 mb-5">
            <h2 className="text-sm font-medium text-[#4A4A50] mb-4">{t('simulate')}</h2>
            <div className="space-y-3">
              <input type="text" placeholder={t('placeholder')}
                value={tapValue} onChange={e => setTapValue(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleTap()}
                className="w-full bg-[#F4F7FC] border border-[#D8E2F0] rounded-lg px-4 py-2.5 text-sm text-[#2F2E2E] placeholder-gray-600 focus:outline-none focus:border-indigo-500"
              />
              <div className="flex gap-2">
                {['NFC', 'QR', 'RFID', 'MANUAL'].map(c => (
                  <button key={c} onClick={() => setChannel(c)}
                    className={`flex-1 py-2 rounded-lg text-xs font-medium transition-colors ${
                      channel === c ? 'bg-[#7B5BF2] text-white' : 'bg-[#F4F7FC] text-[#808085] hover:text-[#4A4A50]'
                    }`}>{c}</button>
                ))}
              </div>
              <button onClick={handleTap} disabled={tapping || !tapValue.trim()}
                className="w-full bg-[#7B5BF2] hover:bg-[#7B5BF2] disabled:opacity-40 text-white text-sm font-medium py-2.5 rounded-lg transition-colors">
                {tapping ? t('processing') : t('simulateBtn', { channel })}
              </button>
            </div>

            <div className="mt-4 pt-4 border-t border-[#D8E2F0]">
              <div className="text-xs text-[#A0A0A8] mb-2">{t('presets')}</div>
              <div className="space-y-1">
                {[
                  { label: 'Remera OLGA (NFC)', value: '04AA01BB02CC03', ch: 'NFC' },
                  { label: 'Medalla 10K (NFC)', value: '04MEDAL000001',  ch: 'NFC' },
                  { label: 'Medalla 10K (QR)',  value: 'https://cap.demo/a/MEDAL-10K-0001', ch: 'QR' },
                  { label: 'Remera RFID',       value: 'E28011700000020818900001', ch: 'RFID' },
                ].map(p => (
                  <button key={p.value} onClick={() => { setTapValue(p.value); setChannel(p.ch) }}
                    className="w-full text-left text-xs text-[#808085] hover:text-[#4A4A50] py-1 px-2 rounded hover:bg-[#F4F7FC] transition-colors">
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {result && (
            <div className={`border rounded-xl p-6 ${result.error ? 'bg-red-500/5 border-red-500/20' : 'bg-white border-[#D8E2F0]'}`}>
              {result.error ? (
                <div className="text-sm text-red-400">{result.error}</div>
              ) : (
                <>
                  <div className="text-base font-medium text-[#2F2E2E] mb-4">{result.message}</div>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-[#A0A0A8] w-20">{t('asset')}</span>
                      <span className="text-sm text-[#4A4A50]">{result.asset?.product_name}</span>
                      <span className="text-xs font-mono text-[#A0A0A8]">{result.asset?.serial_number}</span>
                    </div>
                    {result.party && (
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-[#A0A0A8] w-20">{t('party')}</span>
                        <span className="text-sm text-[#4A4A50]">{result.party.name}</span>
                        <span className="text-xs text-[#A0A0A8]">{result.party.partyType}</span>
                      </div>
                    )}
                    {result.campaign && (
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-[#A0A0A8] w-20">{t('campaign')}</span>
                        <span className="text-sm text-[#7B5BF2]">{result.campaign.name}</span>
                      </div>
                    )}
                    {result.unlockedRewards?.length > 0 && (
                      <div className="pt-3 border-t border-[#D8E2F0]">
                        <div className="text-xs text-[#A0A0A8] mb-2">{t('unlockedRewards')}</div>
                        <div className="space-y-2">
                          {result.unlockedRewards.map((r: any) => (
                            <div key={r.id} className="flex items-center gap-2 bg-[#7B5BF2]/10 border border-[#7B5BF2]/20 rounded-lg px-3 py-2">
                              <span>{rewardIcon[r.reward_type] ?? '🎁'}</span>
                              <div>
                                <div className="text-xs font-medium text-[#9B7BFF]">{r.name}</div>
                                <div className="text-xs text-[#808085]">{r.description}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <div>
          <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden">
            <div className="px-5 py-3 border-b border-[#D8E2F0]">
              <span className="text-xs font-medium text-[#808085]">{t('recentInteractions')}</span>
            </div>
            {loading ? (
              <div className="text-[#A0A0A8] text-sm p-5">{tCommon('loading')}</div>
            ) : (
              <div className="divide-y divide-gray-800/50">
                {events.map((e: any) => (
                  <div key={e.id} className="px-5 py-3">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-medium ${channelColor[e.channel] ?? 'text-[#808085]'}`}>{e.channel}</span>
                        <span className="text-xs text-[#A0A0A8]">{e.event_type}</span>
                      </div>
                      <span className="text-xs text-[#B0B0B8]">{new Date(e.created_at).toLocaleTimeString()}</span>
                    </div>
                    <div className="text-sm text-[#4A4A50]">{e.product_name ?? '—'}</div>
                    <div className="text-xs text-[#A0A0A8]">{e.party_name ?? t('anonymous')} · {e.campaign_name ?? t('noCampaign')}</div>
                  </div>
                ))}
                {events.length === 0 && (
                  <div className="text-center py-8 text-[#A0A0A8] text-sm">{t('noInteractions')}</div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
