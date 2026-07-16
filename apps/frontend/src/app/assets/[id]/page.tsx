'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import { AssignOwnershipModal } from '@/components/features/AssignOwnershipModal'
import { SellAssetModal } from '@/components/features/SellAssetModal'
import { useAuth } from '@/hooks/useAuth'
import { canAccess } from '@/lib/auth'
import { useToast } from '@/components/ui/Toast'

const statusColor: Record<string, string> = {
  IN_STOCK:  'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  SOLD:      'text-blue-400 bg-blue-500/10 border-blue-500/20',
  ASSIGNED:  'text-violet-400 bg-violet-500/10 border-violet-500/20',
  CREATED:   'text-[#808085] bg-[#F4F7FC] border-[#D8E2F0]',
  ACTIVE:    'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
  LOST:      'text-red-400 bg-red-500/10 border-red-500/20',
  DAMAGED:   'text-orange-400 bg-orange-500/10 border-orange-500/20',
  RETIRED:   'text-[#A0A0A8] bg-[#F4F7FC] border-[#D8E2F0]',
}

const techColor: Record<string, string> = {
  RFID_EPC: 'text-[#7B5BF2] bg-[#7B5BF2]/10',
  NFC_UID:  'text-cyan-400 bg-cyan-500/10',
  QR_CODE:  'text-yellow-400 bg-yellow-500/10',
  BARCODE:  'text-[#808085] bg-[#F4F7FC]',
}

function TimelineEvent({ event }: { event: any }) {
  const type    = event.type as string
  const subtype = event.subtype as string
  const data    = event.data ?? {}

  const config = {
    read:       { icon: '⬡', color: 'text-[#7B5BF2] bg-[#7B5BF2]/10 border-[#7B5BF2]/20',   label: 'Lectura' },
    inventory:  { icon: '⊞', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20', label: 'Inventario' },
    engagement: { icon: '◎', color: 'text-pink-400 bg-pink-500/10 border-pink-500/20',          label: 'Experiencia' },
  }[type] ?? { icon: '·', color: 'text-[#808085] bg-[#F4F7FC] border-[#D8E2F0]', label: type }

  function renderDetail() {
    if (type === 'read') {
      const tech   = data.technology ?? subtype
      const rssi   = data.rssi ?? data.signalStrength
      const reader = data.reader ?? data.sourceId
      return (
        <div className="flex flex-wrap gap-3 mt-1">
          {tech   && <span className="text-xs text-[#808085]">Tecnología: <span className="text-[#4A4A50]">{tech}</span></span>}
          {rssi   && <span className="text-xs text-[#808085]">Señal: <span className="text-[#9B7BFF]">{rssi} dBm</span></span>}
          {reader && <span className="text-xs text-[#808085]">Lector: <span className="text-[#4A4A50]">{reader}</span></span>}
          {data.simulated && <span className="text-xs text-[#A0A0A8] italic">simulado</span>}
        </div>
      )
    }
    if (type === 'inventory') {
      const labels: Record<string, string> = {
        SCANNED: '✓ Escaneado en inventario', MISSING: '⚠ Faltante',
        FOUND: '✓ Encontrado', MOVED: '→ Movido', RECEIVED: '↓ Recibido',
        SOLD: '$ Vendido', RETURNED: '↩ Devuelto', DAMAGED: '✗ Dañado',
        ASSIGNED_TO_EVENT: '◆ Asignado a evento',
      }
      return (
        <div className="mt-1">
          <span className="text-xs text-[#808085]">{labels[subtype] ?? subtype}</span>
          {data.source && <span className="text-xs text-[#A0A0A8] ml-2">vía {data.source}</span>}
        </div>
      )
    }
    if (type === 'engagement') {
      const labels: Record<string, string> = {
        NFC_TAP: '📱 Tap NFC', QR_SCAN: '▦ Escaneo QR',
        WELCOME_VIEWED: '👋 Bienvenida', CONTENT_UNLOCKED: '🎬 Contenido desbloqueado',
        REWARD_CLAIMED: '🏅 Recompensa', CHECKPOINT_REACHED: '✓ Checkpoint',
        AUTHENTICATED: '🔑 Autenticado', PROFILE_LINKED: '👤 Perfil vinculado',
      }
      let identifier = ''
      try {
        const parsed = typeof data === 'string' ? JSON.parse(data) : data
        identifier = parsed.identifierValue ?? ''
      } catch {}
      return (
        <div className="mt-1 space-y-0.5">
          <div className="text-xs text-[#808085]">{labels[subtype] ?? subtype}</div>
          {identifier && <div className="text-xs text-[#A0A0A8] font-mono">ID: {identifier}</div>}
        </div>
      )
    }
    return null
  }

  return (
    <div className="flex items-start gap-4 px-5 py-4">
      <div className={`w-8 h-8 rounded-lg border flex items-center justify-center flex-shrink-0 text-sm ${config.color}`}>
        {config.icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-[#4A4A50]">{config.label}</span>
            <span className="text-xs text-[#A0A0A8] bg-[#F4F7FC] px-1.5 py-0.5 rounded">{subtype}</span>
          </div>
          <span className="text-xs text-[#A0A0A8] flex-shrink-0 ml-4">
            {new Date(event.timestamp).toLocaleString('es-AR', {
              day: '2-digit', month: '2-digit', year: 'numeric',
              hour: '2-digit', minute: '2-digit',
            })}
          </span>
        </div>
        {renderDetail()}
      </div>
    </div>
  )
}

export default function AssetDetailPage() {
  const { id }   = useParams()
  const router   = useRouter()
  const { user } = useAuth()
  const toast    = useToast()

  const [asset, setAsset]           = useState<any>(null)
  const [timeline, setTimeline]     = useState<any[]>([])
  const [owner, setOwner]           = useState<any>(null)
  const [loading, setLoading]       = useState(true)
  const [showAssign, setShowAssign] = useState(false)
  const [showSell, setShowSell]     = useState(false)

  const canAssign = user && canAccess(user.role, 'inventory')

  function loadData() {
    if (!id) return
    Promise.all([
      api.assets.get(id as string),
      api.assets.timeline(id as string),
      api.ownership.activeOwner(id as string).catch(() => null),
    ]).then(([a, t, o]) => {
      setAsset(a); setTimeline(t); setOwner(o); setLoading(false)
    }).catch(() => setLoading(false))
  }

  useEffect(() => { loadData() }, [id])

  if (loading) return <div className="flex items-center justify-center h-full"><div className="text-[#A0A0A8] text-sm">Cargando...</div></div>
  if (!asset)  return <div className="flex items-center justify-center h-full"><div className="text-[#A0A0A8] text-sm">Asset no encontrado</div></div>

  const imageUrl = asset.product_attributes?.imageUrl

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <button onClick={() => router.back()}
        className="text-xs text-[#A0A0A8] hover:text-[#808085] mb-6 flex items-center gap-1 transition-colors">
        ← Volver
      </button>

      <div className="flex items-start justify-between mb-8">
        <div className="flex items-start gap-4">
          {imageUrl && (
            <div className="w-16 h-16 rounded-xl overflow-hidden border border-[#D8E2F0] flex-shrink-0">
              <img src={imageUrl} alt={asset.product_name} className="w-full h-full object-cover" />
            </div>
          )}
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-semibold text-[#2F2E2E] font-mono">{asset.serial_number}</h1>
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${statusColor[asset.status] ?? ''}`}>
                {asset.status}
              </span>
            </div>
            <p className="text-sm text-[#808085]">{asset.product_name}</p>
            <p className="text-xs text-[#A0A0A8] font-mono mt-0.5">{asset.product_sku}</p>
          </div>
        </div>

        {/* Action buttons */}
        {canAssign && asset.status !== 'SOLD' && asset.status !== 'RETIRED' && (
          <div className="flex gap-2">
            <button onClick={() => setShowSell(true)}
              className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium px-3 py-2 rounded-lg transition-colors">
              $ Registrar venta
            </button>
            <button onClick={() => setShowAssign(true)}
              className="bg-[#F4F7FC] hover:bg-[#E2EAF4] text-[#4A4A50] text-xs font-medium px-3 py-2 rounded-lg transition-colors">
              Asignar
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-1 space-y-4">

          <div className="bg-white border border-[#D8E2F0] rounded-xl p-5">
            <div className="text-xs font-medium text-[#808085] mb-3">Ubicación</div>
            <div className="text-sm text-[#4A4A50]">{asset.location_name ?? '—'}</div>
            {asset.location_type && <div className="text-xs text-[#A0A0A8] mt-1">{asset.location_type}</div>}
          </div>

          <div className="bg-white border border-[#D8E2F0] rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="text-xs font-medium text-[#808085]">Propietario</div>
              {canAssign && asset.status !== 'SOLD' && (
                <button onClick={() => setShowAssign(true)}
                  className="text-xs text-[#7B5BF2] hover:text-[#9B7BFF] transition-colors">
                  {owner ? 'Cambiar' : '+ Asignar'}
                </button>
              )}
            </div>
            {owner ? (
              <>
                <div className="text-sm text-[#4A4A50]">{owner.party_name}</div>
                <div className="text-xs text-[#A0A0A8] mt-1">{owner.party_type}</div>
                {owner.email && <div className="text-xs text-[#A0A0A8]">{owner.email}</div>}
                <div className="text-xs text-[#7B5BF2] mt-1">{owner.ownership_type}</div>
              </>
            ) : (
              <div className="text-sm text-[#A0A0A8]">Sin propietario asignado</div>
            )}
          </div>

          <div className="bg-white border border-[#D8E2F0] rounded-xl p-5">
            <div className="text-xs font-medium text-[#808085] mb-3">Identificadores</div>
            <div className="space-y-2">
              {(asset.identifiers ?? []).map((id: any, i: number) => {
                const type  = id.identifier_type  ?? id.identifierType
                const value = id.identifier_value ?? id.identifierValue
                return (
                  <div key={i} className="flex items-start gap-2">
                    <span className={`text-xs font-medium px-1.5 py-0.5 rounded mt-0.5 ${techColor[type] ?? 'text-[#808085] bg-[#F4F7FC]'}`}>
                      {type?.replace('_', ' ')}
                    </span>
                    <span className="text-xs font-mono text-[#808085] break-all">{value}</span>
                  </div>
                )
              })}
              {(!asset.identifiers || asset.identifiers.length === 0) && (
                <div className="text-xs text-[#A0A0A8]">Sin identificadores</div>
              )}
            </div>
          </div>

          {asset.product_attributes && Object.keys(asset.product_attributes).filter(k => k !== 'imageUrl' && k !== 'images' && k !== 'videos').length > 0 && (
            <div className="bg-white border border-[#D8E2F0] rounded-xl p-5">
              <div className="text-xs font-medium text-[#808085] mb-3">Atributos</div>
              <div className="space-y-1.5">
                {Object.entries(asset.product_attributes)
                  .filter(([k]) => !['imageUrl','images','videos'].includes(k))
                  .map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between">
                      <span className="text-xs text-[#A0A0A8] capitalize">{k}</span>
                      <span className="text-xs text-[#4A4A50]">{String(v)}</span>
                    </div>
                  ))}
              </div>
            </div>
          )}

          <div className="bg-white border border-[#D8E2F0] rounded-xl p-5">
            <div className="text-xs font-medium text-[#808085] mb-3">Info</div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#A0A0A8]">Creado</span>
                <span className="text-xs text-[#808085]">{new Date(asset.created_at).toLocaleDateString('es-AR')}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#A0A0A8]">Actualizado</span>
                <span className="text-xs text-[#808085]">{new Date(asset.updated_at).toLocaleDateString('es-AR')}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#A0A0A8]">ID</span>
                <span className="text-xs font-mono text-[#A0A0A8]">{asset.id.substring(0, 8)}...</span>
              </div>
            </div>
          </div>
        </div>

        <div className="col-span-2">
          <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#D8E2F0] flex items-center justify-between">
              <span className="text-sm font-medium text-[#4A4A50]">Timeline de eventos</span>
              <span className="text-xs text-[#A0A0A8]">{timeline.length} eventos</span>
            </div>
            {timeline.length === 0 ? (
              <div className="text-center py-12 text-[#A0A0A8] text-sm">Sin eventos registrados</div>
            ) : (
              <div className="divide-y divide-gray-800/50 max-h-[600px] overflow-auto">
                {timeline.map((event: any, i: number) => (
                  <TimelineEvent key={i} event={event} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <AssignOwnershipModal
        open={showAssign} onClose={() => setShowAssign(false)}
        assetId={id as string}
        onAssigned={() => { loadData(); setShowAssign(false) }}
      />

      <SellAssetModal
        open={showSell} onClose={() => setShowSell(false)}
        asset={asset}
        onSold={() => { loadData(); setShowSell(false) }}
      />
    </div>
  )
}
