'use client'
import { useEffect, useState, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { receptionApi } from '@/lib/api'
import { useToast } from '@/components/ui/Toast'
import { useConfirm } from '@/components/ui/ConfirmDialog'

const resultColor: Record<string, string> = {
  NEW_ASSET:        'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  EXISTING_ASSET:   'text-blue-400 bg-blue-500/10 border-blue-500/20',
  UNKNOWN_PRODUCT:  'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
  ALREADY_RECEIVED: 'text-[#808085] bg-[#F4F7FC] border-[#D8E2F0]',
}

const resultIcon: Record<string, string> = {
  NEW_ASSET:        '✓',
  EXISTING_ASSET:   '↑',
  UNKNOWN_PRODUCT:  '⚠',
  ALREADY_RECEIVED: '↻',
}

const TECH_OPTIONS = [
  { tech: 'RFID',   type: 'RFID_EPC', label: 'RFID' },
  { tech: 'NFC',    type: 'NFC_UID',  label: 'NFC'  },
  { tech: 'QR',     type: 'QR_CODE',  label: 'QR'   },
  { tech: 'MANUAL', type: 'RFID_EPC', label: 'Manual'},
]

export default function ReceptionDetailPage() {
  const { id }   = useParams()
  const router   = useRouter()
  const toast    = useToast()
  const confirm  = useConfirm()
  const inputRef = useRef<HTMLInputElement>(null)

  const [order, setOrder]           = useState<any>(null)
  const [loading, setLoading]       = useState(true)
  const [scanning, setScanning]     = useState(false)
  const [manualValue, setManualValue] = useState('')
  const [tech, setTech]             = useState(TECH_OPTIONS[0])
  const [lastResult, setLastResult] = useState<any>(null)
  const [completing, setCompleting] = useState(false)

  function loadOrder() {
    if (!id) return
    receptionApi.get(id as string)
      .then(o => { setOrder(o); setLoading(false) })
      .catch(() => setLoading(false))
  }

  useEffect(() => { loadOrder() }, [id])

  async function processTag(value: string) {
    if (!value.trim()) return
    setScanning(true)
    try {
      const result = await receptionApi.scan(id as string, {
        identifierValue: value.trim(),
        identifierType:  tech.type,
        technology:      tech.tech,
      })
      setLastResult(result)

      if (result.result === 'NEW_ASSET' || result.result === 'EXISTING_ASSET') {
        toast.success(result.message, result.productName ?? '')
      } else if (result.result === 'ALREADY_RECEIVED') {
        toast.warning('Ya recibido', result.message)
      } else {
        toast.warning('Tag desconocido', result.message)
      }

      loadOrder()
    } catch (e: any) {
      toast.error('Error al procesar tag', e.message)
    }
    setScanning(false)
    setManualValue('')
    inputRef.current?.focus()
  }

  async function handleComplete() {
    const ok = await confirm({
      title:        'Completar recepción',
      message:      `¿Confirmás el cierre de ${order.order_number}? Se recibieron ${order.received_count} de ${order.expected_count} unidades esperadas.`,
      confirmLabel: 'Completar',
      variant:      'info',
    })
    if (!ok) return
    setCompleting(true)
    try {
      await receptionApi.complete(id as string)
      toast.success('Recepción completada', order.order_number)
      loadOrder()
    } catch (e: any) {
      toast.error('Error', e.message)
    }
    setCompleting(false)
  }

  async function handleCancel() {
    const ok = await confirm({
      title:        'Cancelar recepción',
      message:      '¿Cancelás esta recepción? Los assets ya recibidos quedarán en stock.',
      confirmLabel: 'Cancelar recepción',
      variant:      'danger',
    })
    if (!ok) return
    await receptionApi.cancel(id as string)
    toast.success('Recepción cancelada')
    loadOrder()
  }

  if (loading) return <div className="flex items-center justify-center h-full"><div className="text-[#A0A0A8] text-sm">Cargando...</div></div>
  if (!order)  return <div className="flex items-center justify-center h-full"><div className="text-[#A0A0A8] text-sm">Recepción no encontrada</div></div>

  const isActive    = order.status === 'IN_PROGRESS' || order.status === 'DRAFT'
  const isCompleted = order.status === 'COMPLETED'

  // Cálculo correcto del progreso — capeado al 100%
  const pct         = order.expected_count > 0
    ? Math.min(Math.round((order.received_count / order.expected_count) * 100), 100)
    : 0
  const hasExcess   = order.received_count > order.expected_count
  const excessCount = order.received_count - order.expected_count

  // Separar eventos por tipo de coincidencia con items de la orden
  const expectedProductIds = new Set(order.items.map((i: any) => i.product_id))
  const eventsExpected  = order.events.filter((e: any) => e.product_id && expectedProductIds.has(e.product_id))
  const eventsOther     = order.events.filter((e: any) => !e.product_id || !expectedProductIds.has(e.product_id))

  const newAssets      = order.events.filter((e: any) => e.result === 'NEW_ASSET').length
  const existingAssets = order.events.filter((e: any) => e.result === 'EXISTING_ASSET').length
  const unknown        = order.events.filter((e: any) => e.result === 'UNKNOWN_PRODUCT').length

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <button onClick={() => router.back()}
        className="text-xs text-[#A0A0A8] hover:text-[#808085] mb-6 flex items-center gap-1 transition-colors">
        ← Volver a recepciones
      </button>

      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-semibold text-[#2F2E2E] font-mono">{order.order_number}</h1>
            <span className={`text-xs font-medium px-2 py-0.5 rounded ${
              order.status === 'COMPLETED'   ? 'text-emerald-400 bg-emerald-500/10' :
              order.status === 'IN_PROGRESS' ? 'text-yellow-400 bg-yellow-500/10'  :
              order.status === 'CANCELLED'   ? 'text-red-400 bg-red-500/10'        :
              'text-[#808085] bg-[#F4F7FC]'
            }`}>{order.status}</span>
          </div>
          {order.supplier      && <div className="text-sm text-[#808085]">Proveedor: {order.supplier}</div>}
          {order.location_name && <div className="text-xs text-[#A0A0A8]">Destino: {order.location_name}</div>}
        </div>
        {isActive && (
          <div className="flex gap-2">
            <button onClick={handleCancel}
              className="text-xs text-red-400 hover:text-red-300 px-3 py-2 rounded-lg border border-red-500/20 hover:bg-red-500/10 transition-colors">
              Cancelar
            </button>
            <button onClick={handleComplete} disabled={completing}
              className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-medium px-4 py-2 rounded-lg transition-colors">
              ✓ Completar recepción
            </button>
          </div>
        )}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-4 gap-3 mb-4">
        {[
          { label: 'Esperados',    value: order.expected_count, color: 'text-[#4A4A50]' },
          { label: 'Recibidos',    value: order.received_count, color: hasExcess ? 'text-yellow-400' : 'text-emerald-400' },
          { label: 'Nuevos',       value: newAssets,            color: 'text-[#7B5BF2]' },
          { label: 'Desconocidos', value: unknown,              color: unknown > 0 ? 'text-yellow-400' : 'text-[#A0A0A8]' },
        ].map(s => (
          <div key={s.label} className="bg-white border border-[#D8E2F0] rounded-xl p-4 text-center">
            <div className={`text-2xl font-semibold ${s.color}`}>{s.value}</div>
            <div className="text-xs text-[#A0A0A8] mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Warning exceso */}
      {hasExcess && (
        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl px-4 py-3 mb-4 flex items-center gap-3">
          <span className="text-yellow-400 text-lg">⚠</span>
          <div>
            <div className="text-sm font-medium text-yellow-400">Exceso de recepción</div>
            <div className="text-xs text-yellow-600">
              Se recibieron {excessCount} unidad{excessCount > 1 ? 'es' : ''} más de las esperadas.
              Revisá si los productos escaneados corresponden a esta orden.
            </div>
          </div>
        </div>
      )}

      {/* Progress bar — capeado al 100% */}
      <div className="bg-white border border-[#D8E2F0] rounded-xl p-4 mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-[#808085]">Progreso de recepción</span>
          <div className="flex items-center gap-2">
            {hasExcess && (
              <span className="text-xs text-yellow-400">
                +{excessCount} extras
              </span>
            )}
            <span className="text-sm font-semibold text-[#2F2E2E]">{pct}%</span>
          </div>
        </div>
        <div className="h-2 bg-[#F4F7FC] rounded-full overflow-hidden">
          <div className={`h-full rounded-full transition-all duration-500 ${
            hasExcess ? 'bg-yellow-500' : pct === 100 ? 'bg-emerald-500' : 'bg-[#7B5BF2]'
          }`} style={{ width: `${pct}%` }} />
        </div>
        <div className="flex justify-between text-xs text-[#B0B0B8] mt-1">
          <span>0</span>
          <span>{order.expected_count} esperados</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">

        {/* Left panel */}
        <div className="col-span-1 space-y-4">

          {/* Productos esperados con detalle */}
          <div className="bg-white border border-[#D8E2F0] rounded-xl p-5">
            <div className="text-xs font-medium text-[#808085] mb-3">Productos esperados</div>
            <div className="space-y-3">
              {order.items.map((item: any) => {
                const itemPct     = item.expected_quantity > 0
                  ? Math.min(Math.round((item.received_quantity / item.expected_quantity) * 100), 100)
                  : 0
                const itemExcess  = item.received_quantity > item.expected_quantity
                const itemDone    = item.received_quantity >= item.expected_quantity
                return (
                  <div key={item.id}>
                    <div className="flex items-center justify-between mb-1">
                      <div>
                        <div className="text-xs text-[#4A4A50]">{item.product_name}</div>
                        <div className="text-xs text-[#A0A0A8] font-mono">{item.product_sku}</div>
                      </div>
                      <span className={`text-xs font-medium ${
                        itemExcess ? 'text-yellow-400' :
                        itemDone   ? 'text-emerald-400' : 'text-[#808085]'
                      }`}>
                        {item.received_quantity}/{item.expected_quantity}
                        {itemExcess && <span className="ml-1">⚠</span>}
                        {itemDone && !itemExcess && <span className="ml-1">✓</span>}
                      </span>
                    </div>
                    <div className="h-1.5 bg-[#F4F7FC] rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all ${
                        itemExcess ? 'bg-yellow-500' :
                        itemDone   ? 'bg-emerald-500' : 'bg-[#7B5BF2]'
                      }`} style={{ width: `${itemPct}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Tags de otros productos */}
            {eventsOther.filter((e: any) => e.result !== 'UNKNOWN_PRODUCT' && e.result !== 'ALREADY_RECEIVED').length > 0 && (
              <div className="mt-4 pt-4 border-t border-[#D8E2F0]">
                <div className="text-xs text-yellow-400 mb-2">
                  ⚠ Productos fuera de orden ({eventsOther.filter((e: any) => e.result !== 'UNKNOWN_PRODUCT').length})
                </div>
                {Array.from(
                  new Set(eventsOther
                    .filter((e: any) => e.product_id && e.result !== 'UNKNOWN_PRODUCT')
                    .map((e: any) => e.product_id)
                  )
                ).map((pid: any) => {
                  const evs = eventsOther.filter((e: any) => e.product_id === pid)
                  return (
                    <div key={pid} className="flex justify-between text-xs py-1">
                      <span className="text-[#808085]">{evs[0]?.product_name}</span>
                      <span className="text-yellow-400">{evs.length} u.</span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Scanner */}
          {isActive && (
            <div className="bg-white border border-[#D8E2F0] rounded-xl p-5">
              <div className="text-xs font-medium text-[#808085] mb-3">Escanear tag</div>
              <div className="grid grid-cols-4 gap-1 mb-3">
                {TECH_OPTIONS.map(t => (
                  <button key={t.tech} type="button" onClick={() => setTech(t)}
                    className={`py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      tech.tech === t.tech ? 'bg-[#7B5BF2] text-white' : 'bg-[#F4F7FC] text-[#808085] hover:text-[#4A4A50]'
                    }`}>{t.label}</button>
                ))}
              </div>
              <input
                ref={inputRef}
                className="w-full bg-[#F4F7FC] border border-[#D8E2F0] rounded-lg px-3 py-2.5 text-sm text-[#2F2E2E] placeholder-gray-600 focus:outline-none focus:border-indigo-500 mb-2"
                placeholder={`Valor del tag ${tech.label}...`}
                value={manualValue}
                onChange={e => setManualValue(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && processTag(manualValue)}
                disabled={scanning}
                autoFocus
              />
              <button onClick={() => processTag(manualValue)}
                disabled={scanning || !manualValue.trim()}
                className="w-full bg-[#7B5BF2] hover:bg-[#7B5BF2] disabled:opacity-40 text-white text-xs font-medium py-2 rounded-lg transition-colors">
                {scanning ? '⟳ Procesando...' : '▶ Recibir tag'}
              </button>
              <div className="mt-3 pt-3 border-t border-[#D8E2F0]">
                <div className="text-xs text-[#A0A0A8] mb-2">Tags de prueba</div>
                <div className="space-y-1">
                  {[
                    { label: 'RFID — Remera 0001', value: 'E28011700000020818900001', tech: TECH_OPTIONS[0] },
                    { label: 'RFID — Remera 0002', value: 'E28011700000020818900002', tech: TECH_OPTIONS[0] },
                    { label: 'NFC — Medalla 0001', value: '04MEDAL000001',            tech: TECH_OPTIONS[1] },
                  ].map(p => (
                    <button key={p.value} type="button"
                      onClick={() => { setManualValue(p.value); setTech(p.tech) }}
                      className="w-full text-left text-xs text-[#A0A0A8] hover:text-[#4A4A50] py-1 px-2 rounded hover:bg-[#F4F7FC] transition-colors">
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Last result */}
          {lastResult && (
            <div className={`border rounded-xl p-4 ${resultColor[lastResult.result] ?? ''}`}>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-lg">{resultIcon[lastResult.result]}</span>
                <span className="text-xs font-medium">{lastResult.result}</span>
              </div>
              <div className="text-xs text-[#4A4A50]">{lastResult.message}</div>
              {lastResult.serialNumber && (
                <div className="text-xs font-mono text-[#808085] mt-1">{lastResult.serialNumber}</div>
              )}
              {lastResult.productName && (
                <div className="text-xs text-[#808085]">{lastResult.productName}</div>
              )}
            </div>
          )}
        </div>

        {/* Events feed */}
        <div className="col-span-2">
          <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-[#D8E2F0]">
              <span className="text-sm font-medium text-[#4A4A50]">Lecturas de esta sesión</span>
              <div className="flex items-center gap-3 text-xs text-[#A0A0A8]">
                {eventsExpected.length > 0 && (
                  <span className="text-emerald-400">{eventsExpected.length} correctos</span>
                )}
                {eventsOther.filter((e: any) => e.result !== 'UNKNOWN_PRODUCT').length > 0 && (
                  <span className="text-yellow-400">
                    {eventsOther.filter((e: any) => e.result !== 'UNKNOWN_PRODUCT').length} fuera de orden
                  </span>
                )}
                {unknown > 0 && <span className="text-[#808085]">{unknown} desconocidos</span>}
              </div>
            </div>
            {order.events.length === 0 ? (
              <div className="text-center py-12 text-[#A0A0A8] text-sm">
                {isActive ? 'Esperando lecturas... Escaneá el primer tag' : 'Sin lecturas registradas'}
              </div>
            ) : (
              <div className="divide-y divide-gray-800/50 max-h-[500px] overflow-auto">
                {order.events.map((e: any, i: number) => {
                  const isFromExpected = e.product_id && expectedProductIds.has(e.product_id)
                  return (
                    <div key={e.id ?? i}
                      className={`flex items-center gap-4 px-5 py-3 ${
                        !isFromExpected && e.result !== 'UNKNOWN_PRODUCT' && e.result !== 'ALREADY_RECEIVED'
                          ? 'bg-yellow-500/5' : ''
                      }`}>
                      <div className={`w-7 h-7 rounded-lg border flex items-center justify-center text-xs font-bold flex-shrink-0 ${resultColor[e.result] ?? ''}`}>
                        {resultIcon[e.result] ?? '·'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono text-[#4A4A50] truncate">{e.identifier_value}</span>
                          <span className="text-xs text-[#A0A0A8]">{e.technology}</span>
                          {e.serial_number && (
                            <span className="text-xs font-mono text-[#7B5BF2]">{e.serial_number}</span>
                          )}
                          {!isFromExpected && e.result !== 'UNKNOWN_PRODUCT' && (
                            <span className="text-xs text-yellow-400 bg-yellow-500/10 px-1.5 py-0.5 rounded">
                              fuera de orden
                            </span>
                          )}
                        </div>
                        {e.product_name && (
                          <div className="text-xs text-[#A0A0A8]">{e.product_name} — {e.product_sku}</div>
                        )}
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div className="text-xs text-[#A0A0A8]">
                          {new Date(e.created_at).toLocaleTimeString('es-AR')}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
