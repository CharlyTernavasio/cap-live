'use client'
import { useEffect, useState, useRef } from 'react'
import { useScanner } from '@/hooks/useScanner'
import { api } from '@/lib/api'

const TECH_COLOR: Record<string, string> = {
  RFID:   'text-[#7B5BF2] bg-[#7B5BF2]/10',
  NFC:    'text-cyan-400 bg-cyan-500/10',
  QR:     'text-yellow-400 bg-yellow-500/10',
  BARCODE:'text-[#808085] bg-[#F4F7FC]',
  MANUAL: 'text-[#808085] bg-[#F4F7FC]',
}

const SIGNAL_BAR = (s?: number) => {
  if (!s) return '—'
  if (s > -40) return '████'
  if (s > -55) return '███░'
  if (s > -70) return '██░░'
  return '█░░░'
}

export default function ScannerPage() {
  const { connected, scanning, reads, inventoryUpdate, startScan, stopScan, manualRead, clearReads } = useScanner()

  const [mode, setMode]         = useState<'inventory' | 'engagement'>('inventory')
  const [input, setInput]       = useState<'preset' | 'csv' | 'manual'>('preset')
  const [locations, setLocations] = useState<any[]>([])
  const [assets, setAssets]     = useState<any[]>([])
  const [sessions, setSessions] = useState<any[]>([])
  const [locationId, setLocationId]   = useState('')
  const [sessionId, setSessionId]     = useState('')
  const [intervalMs, setIntervalMs]   = useState(900)
  const [selectedAssets, setSelectedAssets] = useState<string[]>([])
  const [manualValue, setManualValue] = useState('')
  const [manualType, setManualType]   = useState('RFID_EPC')
  const [manualTech, setManualTech]   = useState('RFID')
  const [csvFile, setCsvFile]   = useState<File | null>(null)
  const [csvRows, setCsvRows]   = useState<any[]>([])
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    Promise.all([api.locations.list(), api.assets.list(), api.inventory.sessions()])
      .then(([l, a, s]) => {
        setLocations(l)
        setAssets(a)
        setSessions(s.filter((s: any) => s.status === 'OPEN'))
      })
  }, [])

  async function handleCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setCsvFile(file)
    const text = await file.text()
    const lines = text.split('\n').filter(l => l.trim())
    const header = lines[0].split(',').map(h => h.trim())
    const rows = lines.slice(1).map(line => {
      const vals = line.split(',').map(v => v.trim())
      return header.reduce((obj: any, key, i) => { obj[key] = vals[i]; return obj }, {})
    }).filter(r => r.identifierValue)
    setCsvRows(rows)
  }

  function buildTags(): any[] {
    if (input === 'csv') {
      return csvRows.map(r => ({
        technology:      r.technology     || 'RFID',
        identifierType:  r.identifierType || 'RFID_EPC',
        identifierValue: r.identifierValue,
        locationId:      r.locationId     || locationId || undefined,
        signalStrength:  r.signalStrength  ? parseInt(r.signalStrength) : undefined,
      }))
    }

    // preset
    const selected = assets.filter(a => selectedAssets.includes(a.id))
    const tags: any[] = []
    for (const asset of selected) {
      const ids = Array.isArray(asset.identifiers) ? asset.identifiers : []
      const preferred = mode === 'inventory'
        ? ids.find((i: any) => (i.identifier_type ?? i.identifierType) === 'RFID_EPC')
        : ids.find((i: any) => ['NFC_UID', 'QR_CODE'].includes(i.identifier_type ?? i.identifierType))
      const id = preferred ?? ids[0]
      if (!id) continue
      tags.push({
        technology:      mode === 'inventory' ? 'RFID' : 'NFC',
        identifierType:  id.identifier_type ?? id.identifierType,
        identifierValue: id.identifier_value ?? id.identifierValue,
        locationId:      locationId || undefined,
        signalStrength:  Math.floor(Math.random() * -30) - 35,
      })
    }
    return tags
  }

  function handleStart() {
    const tags       = buildTags()
    const sid        = sessionId || `SCAN_${Date.now()}`
    const singlePass = input === 'csv'  // CSV siempre single pass
    clearReads()
    startScan({ sessionId: sid, locationId: locationId || undefined, intervalMs, tags: tags.length > 0 ? tags : undefined, singlePass })
  }

  function handleManualRead() {
    if (!manualValue.trim()) return
    manualRead({ identifierValue: manualValue.trim(), technology: manualTech, identifierType: manualType, locationId: locationId || undefined })
    setManualValue('')
  }

  function toggleAsset(id: string) {
    setSelectedAssets(prev => prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id])
  }

  const resolvedCount = reads.filter(r => r.resolved).length
  const unknownCount  = reads.filter(r => !r.resolved).length

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-[#2F2E2E]">Simulador de Scanning</h1>
          <p className="text-sm text-[#808085] mt-1">Simulación de lecturas RFID, NFC y QR en tiempo real</p>
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-400' : 'bg-red-400'}`} />
          <span className="text-xs text-[#808085]">{connected ? 'Conectado' : 'Desconectado'}</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-1 space-y-4">

          {/* Mode */}
          <div className="bg-white border border-[#D8E2F0] rounded-xl p-5">
            <div className="text-xs font-medium text-[#808085] mb-3">Modo</div>
            <div className="grid grid-cols-2 gap-2">
              {([['inventory', 'Inventario RFID'], ['engagement', 'Engagement NFC/QR']] as const).map(([m, label]) => (
                <button key={m} onClick={() => setMode(m)}
                  className={`py-2 rounded-lg text-xs font-medium transition-colors ${
                    mode === m ? 'bg-[#7B5BF2] text-white' : 'bg-[#F4F7FC] text-[#808085] hover:text-[#4A4A50]'
                  }`}>{label}</button>
              ))}
            </div>
          </div>

          {/* Input source */}
          <div className="bg-white border border-[#D8E2F0] rounded-xl p-5">
            <div className="text-xs font-medium text-[#808085] mb-3">Fuente de datos</div>
            <div className="grid grid-cols-3 gap-2 mb-4">
              {([['preset', 'Presets'], ['csv', 'CSV'], ['manual', 'Manual']] as const).map(([i, label]) => (
                <button key={i} onClick={() => setInput(i)}
                  className={`py-2 rounded-lg text-xs font-medium transition-colors ${
                    input === i ? 'bg-[#7B5BF2] text-white' : 'bg-[#F4F7FC] text-[#808085] hover:text-[#4A4A50]'
                  }`}>{label}</button>
              ))}
            </div>

            {input === 'preset' && (
              <div>
                <div className="text-xs text-[#A0A0A8] mb-2">Seleccioná assets a simular</div>
                <div className="space-y-1 max-h-48 overflow-auto">
                  {assets.map(a => (
                    <label key={a.id} className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-[#F4F7FC] cursor-pointer">
                      <input type="checkbox" checked={selectedAssets.includes(a.id)}
                        onChange={() => toggleAsset(a.id)} className="accent-indigo-500" />
                      <span className="text-xs text-[#808085]">{a.serial_number}</span>
                      <span className="text-xs text-[#A0A0A8] truncate">{a.product_name}</span>
                    </label>
                  ))}
                </div>
                <button onClick={() => setSelectedAssets(assets.map(a => a.id))}
                  className="mt-2 text-xs text-[#7B5BF2] hover:text-[#9B7BFF]">
                  Seleccionar todos
                </button>
              </div>
            )}

            {input === 'csv' && (
              <div>
                <input ref={fileRef} type="file" accept=".csv" onChange={handleCsvUpload} className="hidden" />
                <button onClick={() => fileRef.current?.click()}
                  className="w-full border border-dashed border-[#D8E2F0] rounded-lg py-4 text-xs text-[#808085] hover:border-gray-600 hover:text-[#808085] transition-colors">
                  {csvFile ? `✓ ${csvFile.name} — ${csvRows.length} tags` : '📁 Subir archivo CSV'}
                </button>
                {csvRows.length > 0 && (
                  <div className="mt-2 space-y-1 max-h-32 overflow-auto">
                    {csvRows.slice(0, 5).map((r, i) => (
                      <div key={i} className="text-xs font-mono text-[#A0A0A8] break-all">
                        {r.technology} · {r.identifierValue}
                      </div>
                    ))}
                    {csvRows.length > 5 && <div className="text-xs text-[#A0A0A8]">+{csvRows.length - 5} más...</div>}
                  </div>
                )}
                <div className="mt-3 p-3 bg-[#F4F7FC] rounded-lg">
                  <div className="text-xs text-[#808085] font-medium mb-1">Formato CSV:</div>
                  <div className="text-xs font-mono text-[#A0A0A8]">technology,identifierType,</div>
                  <div className="text-xs font-mono text-[#A0A0A8]">identifierValue,locationId,signalStrength</div>
                </div>
                {input === 'csv' && csvRows.length > 0 && (
                  <div className="mt-2 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full" />
                    <span className="text-xs text-[#7B5BF2]">Modo single pass — se detiene al terminar el archivo</span>
                  </div>
                )}
              </div>
            )}

            {input === 'manual' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <select value={manualTech} onChange={e => setManualTech(e.target.value)}
                    className="bg-[#F4F7FC] border border-[#D8E2F0] rounded-lg px-2 py-1.5 text-xs text-[#4A4A50] focus:outline-none">
                    {['RFID','NFC','QR','BARCODE','MANUAL'].map(t => <option key={t}>{t}</option>)}
                  </select>
                  <select value={manualType} onChange={e => setManualType(e.target.value)}
                    className="bg-[#F4F7FC] border border-[#D8E2F0] rounded-lg px-2 py-1.5 text-xs text-[#4A4A50] focus:outline-none">
                    {['RFID_EPC','NFC_UID','QR_CODE','BARCODE'].map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <input value={manualValue} onChange={e => setManualValue(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleManualRead()}
                  placeholder="Identifier value..."
                  className="w-full bg-[#F4F7FC] border border-[#D8E2F0] rounded-lg px-3 py-2 text-xs text-[#4A4A50] placeholder-gray-600 focus:outline-none focus:border-indigo-500"
                />
                <button onClick={handleManualRead} disabled={!manualValue.trim()}
                  className="w-full bg-[#7B5BF2] hover:bg-[#7B5BF2] disabled:opacity-40 text-white text-xs font-medium py-2 rounded-lg transition-colors">
                  ▶ Enviar lectura
                </button>
              </div>
            )}
          </div>

          {/* Config */}
          <div className="bg-white border border-[#D8E2F0] rounded-xl p-5 space-y-3">
            <div className="text-xs font-medium text-[#808085]">Configuración</div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-[#A0A0A8]">Velocidad</span>
                <span className="text-xs text-[#808085]">{intervalMs}ms entre lecturas</span>
              </div>
              <input type="range" min="300" max="3000" step="100" value={intervalMs}
                onChange={e => setIntervalMs(parseInt(e.target.value))}
                className="w-full accent-indigo-500" />
              <div className="flex justify-between text-xs text-[#B0B0B8] mt-0.5">
                <span>Rápido (300ms)</span><span>Lento (3s)</span>
              </div>
            </div>
            <div>
              <div className="text-xs text-[#A0A0A8] mb-1">Ubicación</div>
              <select value={locationId} onChange={e => setLocationId(e.target.value)}
                className="w-full bg-[#F4F7FC] border border-[#D8E2F0] rounded-lg px-3 py-1.5 text-xs text-[#4A4A50] focus:outline-none">
                <option value="">Sin ubicación</option>
                {locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>
            {mode === 'inventory' && sessions.length > 0 && (
              <div>
                <div className="text-xs text-[#A0A0A8] mb-1">Sesión de inventario activa</div>
                <select value={sessionId} onChange={e => setSessionId(e.target.value)}
                  className="w-full bg-[#F4F7FC] border border-[#D8E2F0] rounded-lg px-3 py-1.5 text-xs text-[#4A4A50] focus:outline-none">
                  <option value="">Nueva sesión automática</option>
                  {sessions.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.location_name ?? 'Sin ubicación'} — {new Date(s.started_at).toLocaleTimeString()}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {input !== 'manual' && (
            <button onClick={scanning ? stopScan : handleStart} disabled={!connected}
              className={`w-full py-3 rounded-xl text-sm font-medium transition-colors ${
                scanning
                  ? 'bg-red-600 hover:bg-red-500 text-white'
                  : 'bg-[#7B5BF2] hover:bg-[#7B5BF2] disabled:opacity-40 text-white'
              }`}>
              {scanning ? '⏹ Detener scan' : '▶ Iniciar scan'}
            </button>
          )}
        </div>

        {/* Live feed */}
        <div className="col-span-2 space-y-4">
          <div className="grid grid-cols-4 gap-3">
            {[
              { label: 'Total lecturas', value: reads.length,  color: 'text-[#4A4A50]' },
              { label: 'Resueltos',      value: resolvedCount, color: 'text-emerald-400' },
              { label: 'Desconocidos',   value: unknownCount,  color: 'text-red-400' },
              { label: 'Precisión',      value: reads.length > 0 ? `${Math.round(resolvedCount / reads.length * 100)}%` : '—', color: 'text-[#7B5BF2]' },
            ].map(s => (
              <div key={s.label} className="bg-white border border-[#D8E2F0] rounded-xl p-4 text-center">
                <div className={`text-2xl font-semibold ${s.color}`}>{s.value}</div>
                <div className="text-xs text-[#A0A0A8] mt-1">{s.label}</div>
              </div>
            ))}
          </div>

          {inventoryUpdate && mode === 'inventory' && (
            <div className="bg-white border border-[#D8E2F0] rounded-xl p-4">
              <div className="text-xs font-medium text-[#808085] mb-3">Estado del inventario en tiempo real</div>
              <div className="grid grid-cols-4 gap-3">
                {[
                  { label: 'Esperados',  value: inventoryUpdate.expectedCount,  color: 'text-[#4A4A50]' },
                  { label: 'Detectados', value: inventoryUpdate.detectedCount,  color: 'text-emerald-400' },
                  { label: 'Faltantes',  value: inventoryUpdate.missingCount,   color: 'text-red-400' },
                  { label: 'Precisión',  value: `${inventoryUpdate.accuracy}%`, color: 'text-[#7B5BF2]' },
                ].map(s => (
                  <div key={s.label} className="text-center">
                    <div className={`text-xl font-semibold ${s.color}`}>{s.value}</div>
                    <div className="text-xs text-[#A0A0A8]">{s.label}</div>
                  </div>
                ))}
              </div>
              <div className="mt-3 h-1.5 bg-[#F4F7FC] rounded-full overflow-hidden">
                <div className="h-full bg-[#7B5BF2] rounded-full transition-all duration-500"
                  style={{ width: `${inventoryUpdate.accuracy}%` }} />
              </div>
            </div>
          )}

          <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-[#D8E2F0]">
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-[#4A4A50]">Lecturas en vivo</span>
                {scanning && (
                  <span className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                    <span className="text-xs text-emerald-400">Escaneando...</span>
                  </span>
                )}
              </div>
              <button onClick={clearReads} className="text-xs text-[#A0A0A8] hover:text-[#808085] transition-colors">
                Limpiar
              </button>
            </div>

            <div className="divide-y divide-gray-800/50 max-h-[480px] overflow-auto">
              {reads.length === 0 ? (
                <div className="text-center py-16 text-[#A0A0A8] text-sm">
                  {scanning ? 'Esperando lecturas...' : 'Iniciá el scan para ver lecturas en tiempo real'}
                </div>
              ) : (
                reads.map((r, i) => (
                  <div key={`${r.readEventId}-${i}`}
                    className={`flex items-center gap-4 px-5 py-3 ${i === 0 && scanning ? 'bg-[#7B5BF2]/5' : ''}`}>
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-medium flex-shrink-0 ${TECH_COLOR[r.technology] ?? 'text-[#808085] bg-[#F4F7FC]'}`}>
                      {r.technology === 'RFID' ? '⬡' : r.technology === 'NFC' ? '◎' : r.technology === 'QR' ? '▦' : '—'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-xs font-mono text-[#4A4A50] truncate">{r.identifierValue}</span>
                        {r.resolved
                          ? <span className="text-xs text-emerald-400 flex-shrink-0">✓ resuelto</span>
                          : <span className="text-xs text-red-400 flex-shrink-0">✗ desconocido</span>
                        }
                      </div>
                      <div className="text-xs text-[#A0A0A8]">{r.identifierType?.replace('_', ' ')}</div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      {r.signalStrength && (
                        <div className="text-xs font-mono text-[#9B7BFF] mb-0.5">{SIGNAL_BAR(r.signalStrength)}</div>
                      )}
                      <div className="text-xs text-[#A0A0A8]">{new Date(r.readAt).toLocaleTimeString()}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
