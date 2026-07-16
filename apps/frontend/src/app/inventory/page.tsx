'use client'
import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { api } from '@/lib/api'

export default function InventoryPage() {
  const t = useTranslations('inventory')
  const tCommon = useTranslations('common')
  const [sessions, setSessions]     = useState<any[]>([])
  const [selected, setSelected]     = useState<any>(null)
  const [result, setResult]         = useState<any>(null)
  const [locations, setLocations]   = useState<any[]>([])
  const [locationId, setLocationId] = useState('')
  const [scanning, setScanning]     = useState(false)
  const [loading, setLoading]       = useState(true)

  useEffect(() => {
    Promise.all([api.inventory.sessions(), api.locations.list()])
      .then(([s, l]) => { setSessions(s); setLocations(l); setLoading(false) })
  }, [])

  async function createSession() {
    const s = await api.inventory.createSession({ locationId: locationId || undefined, startedBy: 'operator' })
    setSessions(prev => [s, ...prev])
    selectSession(s)
  }

  async function selectSession(s: any) {
    setSelected(s)
    const r = await api.inventory.result(s.id)
    setResult(r)
  }

  async function simulateScan() {
    if (!selected || !result) return
    setScanning(true)
    const tags = [
      { technology: 'RFID', identifierType: 'RFID_EPC', identifierValue: 'E28011700000020818900001' },
      { technology: 'RFID', identifierType: 'RFID_EPC', identifierValue: 'E28011700000020818900002' },
      { technology: 'RFID', identifierType: 'RFID_EPC', identifierValue: 'E28011700000020818900003' },
    ]
    for (const tag of tags) {
      await api.readEvents.process({ ...tag, sourceId: 'MOCK_READER_01', locationId: selected.location_id, signalStrength: -42 })
      await new Promise(r => setTimeout(r, 400))
    }
    const r = await api.inventory.result(selected.id)
    setResult(r)
    setScanning(false)
  }

  const statusColor: Record<string, string> = {
    OPEN: 'text-emerald-400 bg-emerald-500/10', CLOSED: 'text-[#808085] bg-[#F4F7FC]',
    PROCESSING: 'text-yellow-400 bg-yellow-500/10', CANCELLED: 'text-red-400 bg-red-500/10',
  }

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-[#2F2E2E]">{t('title')}</h1>
          <p className="text-sm text-[#808085] mt-1">{t('subtitle')}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-1">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#808085] uppercase tracking-wide">{t('sessions')}</span>
          </div>
          <div className="flex gap-2 mb-4">
            <select value={locationId} onChange={e => setLocationId(e.target.value)}
              className="flex-1 bg-white border border-[#D8E2F0] rounded-lg px-3 py-2 text-xs text-[#808085] focus:outline-none">
              <option value="">{t('anyLocation')}</option>
              {locations.map((l: any) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
            <button onClick={createSession}
              className="bg-[#7B5BF2] hover:bg-[#7B5BF2] text-white text-xs font-medium px-3 py-2 rounded-lg transition-colors whitespace-nowrap">
              {t('newSession')}
            </button>
          </div>
          <div className="space-y-2">
            {sessions.map((s: any) => (
              <button key={s.id} onClick={() => selectSession(s)}
                className={`w-full text-left bg-white border rounded-lg p-3 transition-colors ${
                  selected?.id === s.id ? 'border-indigo-500/50' : 'border-[#D8E2F0] hover:border-[#D8E2F0]'
                }`}>
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-xs font-medium px-1.5 py-0.5 rounded ${statusColor[s.status]}`}>{s.status}</span>
                  <span className="text-xs text-[#A0A0A8]">{s.scanned_count ?? 0} {t('detected').toLowerCase()}</span>
                </div>
                <div className="text-xs text-[#808085] truncate">{s.location_name ?? t('noLocation')}</div>
                <div className="text-xs text-[#B0B0B8] mt-1">{new Date(s.started_at).toLocaleString()}</div>
              </button>
            ))}
            {!loading && sessions.length === 0 && (
              <div className="text-xs text-[#A0A0A8] text-center py-4">{t('noSessions')}</div>
            )}
          </div>
        </div>

        <div className="col-span-2">
          {result ? (
            <>
              <div className="grid grid-cols-4 gap-3 mb-5">
                {[
                  { label: t('expected'),  value: result.summary.expectedCount,  color: 'text-[#4A4A50]' },
                  { label: t('detected'),  value: result.summary.detectedCount,  color: 'text-emerald-400' },
                  { label: t('missing'),   value: result.summary.missingCount,   color: 'text-red-400' },
                  { label: t('unknown'),   value: result.summary.unknownCount,   color: 'text-yellow-400' },
                ].map(s => (
                  <div key={s.label} className="bg-white border border-[#D8E2F0] rounded-xl p-4 text-center">
                    <div className={`text-2xl font-semibold ${s.color}`}>{s.value}</div>
                    <div className="text-xs text-[#A0A0A8] mt-1">{s.label}</div>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-[#D8E2F0] rounded-xl p-4 mb-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-[#808085]">{t('accuracy')}</span>
                  <span className="text-sm font-semibold text-[#2F2E2E]">{result.summary.accuracy}%</span>
                </div>
                <div className="h-2 bg-[#F4F7FC] rounded-full overflow-hidden">
                  <div className="h-full bg-[#7B5BF2] rounded-full transition-all duration-500"
                    style={{ width: `${result.summary.accuracy}%` }} />
                </div>
              </div>

              {result.session.status === 'OPEN' && (
                <button onClick={simulateScan} disabled={scanning}
                  className="w-full mb-5 bg-[#7B5BF2] hover:bg-[#7B5BF2] disabled:opacity-50 text-white text-sm font-medium py-2.5 rounded-lg transition-colors">
                  {scanning ? t('scanning') : t('simulate')}
                </button>
              )}

              {result.missing.length > 0 && (
                <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#D8E2F0]">
                    <span className="text-xs font-medium text-red-400">{t('missingAssets', { count: result.missing.length })}</span>
                  </div>
                  {result.missing.map((a: any) => (
                    <div key={a.id} className="flex items-center justify-between px-4 py-3 border-b border-[#E2EAF4]">
                      <div>
                        <div className="text-sm font-mono text-[#808085]">{a.serial_number}</div>
                        <div className="text-xs text-[#A0A0A8]">{a.product_name}</div>
                      </div>
                      <span className="text-xs text-red-400">{t('notFound')}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center justify-center h-48 text-[#A0A0A8] text-sm">{t('selectSession')}</div>
          )}
        </div>
      </div>
    </div>
  )
}
