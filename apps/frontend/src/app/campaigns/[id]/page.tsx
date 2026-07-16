'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import { useToast } from '@/components/ui/Toast'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import Link from 'next/link'

const REWARD_TYPES = [
  { value: 'DISCOUNT',    label: '💰 Descuento',          color: 'text-emerald-600 bg-emerald-50' },
  { value: 'CONTENT',     label: '📱 Contenido digital',  color: 'text-blue-600 bg-blue-50'     },
  { value: 'BADGE',       label: '🏅 Badge / Insignia',   color: 'text-violet-600 bg-violet-50' },
  { value: 'POINTS',      label: '⭐ Puntos',             color: 'text-yellow-600 bg-yellow-50' },
  { value: 'ACCESS',      label: '🎟 Acceso especial',    color: 'text-pink-600 bg-pink-50'     },
  { value: 'CERTIFICATE', label: '📜 Certificado',        color: 'text-indigo-600 bg-indigo-50' },
  { value: 'COLLECTIBLE', label: '🎁 Coleccionable',      color: 'text-orange-600 bg-orange-50' },
]

const ASSET_ROLES = [
  { value: 'MERCHANDISE', label: 'Merchandising' },
  { value: 'ACCESS_PASS', label: 'Pase de acceso' },
  { value: 'MEDAL',       label: 'Medalla'        },
  { value: 'KIT',         label: 'Kit'            },
  { value: 'COLLECTIBLE', label: 'Coleccionable'  },
  { value: 'REWARD',      label: 'Reward físico'  },
]

type Tab = 'assets' | 'rewards' | 'activity'

export default function CampaignDetailPage() {
  const { id }  = useParams()
  const router  = useRouter()
  const toast   = useToast()
  const confirm = useConfirm()

  const [campaign, setCampaign]   = useState<any>(null)
  const [loading, setLoading]     = useState(true)
  const [tab, setTab]             = useState<Tab>('assets')

  // Asset assignment
  const [products, setProducts]   = useState<any[]>([])
  const [allAssets, setAllAssets] = useState<any[]>([])
  const [showAddAsset, setShowAddAsset] = useState(false)
  const [addMode, setAddMode]     = useState<'single' | 'product'>('product')
  const [selectedProduct, setSelectedProduct] = useState('')
  const [selectedAsset, setSelectedAsset]     = useState('')
  const [selectedRole, setSelectedRole]       = useState('MERCHANDISE')
  const [adding, setAdding]       = useState(false)

  // Reward form
  const [showNewReward, setShowNewReward] = useState(false)
  const [rewardForm, setRewardForm] = useState({
    name: '', description: '', rewardType: 'BADGE', rulesJson: {}
  })

  function loadCampaign() {
    if (!id) return
    api.campaigns.get(id as string)
      .then(c => { setCampaign(c); setLoading(false) })
      .catch(() => setLoading(false))
  }

  useEffect(() => {
    loadCampaign()
    api.products.list().then(setProducts)
  }, [id])

  async function handleAddByProduct() {
    if (!selectedProduct) return
    setAdding(true)
    try {
      const result = await api.campaigns.addByProduct(id as string, {
        productId: selectedProduct,
        role:      selectedRole,
        status:    'IN_STOCK',
      })
      toast.success(`${result.added} assets agregados a la campaña`)
      setShowAddAsset(false)
      setSelectedProduct('')
      loadCampaign()
    } catch (e: any) {
      toast.error('Error', e.message)
    }
    setAdding(false)
  }

  async function handleAddSingleAsset() {
    if (!selectedAsset) return
    setAdding(true)
    try {
      await api.campaigns.addAsset(id as string, {
        assetId: selectedAsset,
        role:    selectedRole,
      })
      toast.success('Asset agregado a la campaña')
      setShowAddAsset(false)
      setSelectedAsset('')
      loadCampaign()
    } catch (e: any) {
      toast.error('Error', e.message)
    }
    setAdding(false)
  }

  async function handleLoadAssetsForProduct(productId: string) {
    if (!productId) return
    const assets = await api.assets.list({ productId, status: 'IN_STOCK' })
    const assignedIds = new Set(campaign.assets.map((a: any) => a.asset_id))
    setAllAssets(assets.filter((a: any) => !assignedIds.has(a.id)))
  }

  async function handleRemoveAsset(assetId: string, serial: string) {
    const ok = await confirm({
      title: 'Quitar asset',
      message: `¿Quitás ${serial} de la campaña?`,
      confirmLabel: 'Quitar', variant: 'danger',
    })
    if (!ok) return
    try {
      await api.campaigns.removeAsset(id as string, assetId)
      toast.success('Asset quitado de la campaña')
      loadCampaign()
    } catch (e: any) {
      toast.error('Error', e.message)
    }
  }

  async function handleCreateReward() {
    if (!rewardForm.name.trim()) return
    try {
      await api.campaigns.createReward(id as string, rewardForm)
      toast.success('Reward creado', rewardForm.name)
      setShowNewReward(false)
      setRewardForm({ name: '', description: '', rewardType: 'BADGE', rulesJson: {} })
      loadCampaign()
    } catch (e: any) {
      toast.error('Error', e.message)
    }
  }

  async function handleDeleteReward(rewardId: string, name: string) {
    const ok = await confirm({
      title: 'Eliminar reward',
      message: `¿Eliminás el reward "${name}"?`,
      confirmLabel: 'Eliminar', variant: 'danger',
    })
    if (!ok) return
    try {
      await api.campaigns.deleteReward(rewardId)
      toast.success('Reward eliminado')
      loadCampaign()
    } catch (e: any) {
      toast.error('Error', e.message)
    }
  }

  async function toggleCampaignActive() {
    try {
      await api.campaigns.update(id as string, { active: !campaign.active })
      toast.success(campaign.active ? 'Campaña desactivada' : 'Campaña activada')
      loadCampaign()
    } catch (e: any) {
      toast.error('Error', e.message)
    }
  }

  if (loading) return <div className="flex items-center justify-center h-full"><div className="text-[#808085] text-sm">Cargando...</div></div>
  if (!campaign) return <div className="flex items-center justify-center h-full"><div className="text-[#808085] text-sm">Campaña no encontrada</div></div>

  const inputClass = "w-full rounded-lg px-3 py-2 text-sm border focus:outline-none focus:ring-2 focus:ring-violet-300 bg-[#F4F7FC] border-[#D8E2F0] text-[#2F2E2E]"
  const selectClass = inputClass

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <button onClick={() => router.back()}
        className="text-xs text-[#A0A0A8] hover:text-[#808085] mb-6 flex items-center gap-1 transition-colors">
        ← Volver a campañas
      </button>

      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-semibold text-[#2F2E2E]">{campaign.name}</h1>
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
              campaign.active ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'
            }`}>
              {campaign.active ? 'Activa' : 'Inactiva'}
            </span>
          </div>
          {campaign.description && (
            <p className="text-sm text-[#808085]">{campaign.description}</p>
          )}
          <div className="flex items-center gap-4 mt-1 text-xs text-[#A0A0A8]">
            {campaign.start_date && <span>Inicio: {new Date(campaign.start_date).toLocaleDateString('es-AR')}</span>}
            {campaign.end_date   && <span>Fin: {new Date(campaign.end_date).toLocaleDateString('es-AR')}</span>}
          </div>
        </div>
        <button onClick={toggleCampaignActive}
          className={`text-xs font-medium px-3 py-2 rounded-lg border transition-colors ${
            campaign.active
              ? 'border-red-200 text-red-600 hover:bg-red-50'
              : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50'
          }`}>
          {campaign.active ? 'Desactivar' : 'Activar'}
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Assets',        value: campaign.asset_count,       color: 'text-[#7B5BF2]' },
          { label: 'Rewards',       value: campaign.reward_count,      color: 'text-emerald-600' },
          { label: 'Interacciones', value: campaign.engagement_count,  color: 'text-blue-600' },
          { label: 'Participantes', value: campaign.participant_count, color: 'text-orange-600' },
        ].map(k => (
          <div key={k.label} className="bg-white border border-[#D8E2F0] rounded-xl p-4 text-center">
            <div className={`text-2xl font-semibold ${k.color}`}>{k.value}</div>
            <div className="text-xs text-[#A0A0A8] mt-1">{k.label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-white border border-[#D8E2F0] rounded-xl p-1 w-fit">
        {([
          ['assets',   'Assets',       campaign.asset_count],
          ['rewards',  'Rewards',      campaign.reward_count],
          ['activity', 'Actividad',    campaign.engagement_count],
        ] as const).map(([key, label, count]) => (
          <button key={key} onClick={() => setTab(key)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            style={{
              backgroundColor: tab === key ? '#7B5BF2' : 'transparent',
              color:           tab === key ? '#FFFFFF' : '#808085',
            }}>
            {label}
            <span className="text-xs px-1.5 py-0.5 rounded-full"
              style={{
                backgroundColor: tab === key ? 'rgba(255,255,255,0.2)' : '#F4F7FC',
                color:           tab === key ? '#FFFFFF' : '#808085',
              }}>
              {count}
            </span>
          </button>
        ))}
      </div>

      {/* Tab: Assets */}
      {tab === 'assets' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => setShowAddAsset(true)}
              className="text-sm font-medium text-white px-4 py-2 rounded-lg transition-colors"
              style={{ backgroundColor: '#7B5BF2' }}>
              + Agregar assets
            </button>
          </div>

          {/* Add assets panel */}
          {showAddAsset && (
            <div className="bg-white border border-[#D8E2F0] rounded-xl p-5 space-y-4">
              <div className="text-sm font-medium text-[#2F2E2E]">Agregar assets a la campaña</div>

              {/* Mode selector */}
              <div className="flex gap-2">
                {[['product', 'Por producto'], ['single', 'Asset individual']].map(([m, l]) => (
                  <button key={m} type="button" onClick={() => setAddMode(m as any)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors"
                    style={{
                      backgroundColor: addMode === m ? '#7B5BF2' : '#F4F7FC',
                      borderColor:     addMode === m ? '#7B5BF2' : '#D8E2F0',
                      color:           addMode === m ? '#FFFFFF'  : '#4A4A50',
                    }}>
                    {l}
                  </button>
                ))}
              </div>

              {/* Role */}
              <div>
                <label className="block text-xs font-medium text-[#808085] mb-1.5">Rol en la campaña</label>
                <select className={selectClass} value={selectedRole} onChange={e => setSelectedRole(e.target.value)}>
                  {ASSET_ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
              </div>

              {addMode === 'product' ? (
                <div>
                  <label className="block text-xs font-medium text-[#808085] mb-1.5">
                    Producto — se agregarán todos los assets IN_STOCK
                  </label>
                  <select className={selectClass} value={selectedProduct}
                    onChange={e => setSelectedProduct(e.target.value)}>
                    <option value="">Seleccioná un producto...</option>
                    {products.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {p.sku} ({p.stock_count ?? 0} en stock)
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-[#808085] mb-1.5">Producto</label>
                  <select className={selectClass} value={selectedProduct}
                    onChange={e => { setSelectedProduct(e.target.value); handleLoadAssetsForProduct(e.target.value) }}>
                    <option value="">Seleccioná producto...</option>
                    {products.map(p => <option key={p.id} value={p.id}>{p.name} — {p.sku}</option>)}
                  </select>
                  {allAssets.length > 0 && (
                    <div className="mt-2">
                      <label className="block text-xs font-medium text-[#808085] mb-1.5">Asset</label>
                      <select className={selectClass} value={selectedAsset} onChange={e => setSelectedAsset(e.target.value)}>
                        <option value="">Seleccioná asset...</option>
                        {allAssets.map(a => (
                          <option key={a.id} value={a.id}>{a.serial_number}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}

              <div className="flex gap-3">
                <button onClick={() => { setShowAddAsset(false); setSelectedProduct(''); setSelectedAsset('') }}
                  className="flex-1 py-2 rounded-lg text-sm border border-[#D8E2F0] text-[#4A4A50] hover:bg-[#F4F7FC] transition-colors">
                  Cancelar
                </button>
                <button
                  onClick={addMode === 'product' ? handleAddByProduct : handleAddSingleAsset}
                  disabled={adding || (!selectedProduct && !selectedAsset)}
                  className="flex-1 py-2 rounded-lg text-sm text-white font-medium disabled:opacity-40 transition-colors"
                  style={{ backgroundColor: '#7B5BF2' }}>
                  {adding ? 'Agregando...' : 'Agregar'}
                </button>
              </div>
            </div>
          )}

          {/* Assets table */}
          <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden">
            {campaign.assets.length === 0 ? (
              <div className="text-center py-12 text-sm text-[#A0A0A8]">
                Sin assets. Agregá productos o assets individuales para activar la campaña.
              </div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[#D8E2F0]">
                    <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Serial</th>
                    <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Producto</th>
                    <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Rol</th>
                    <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Estado</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {campaign.assets.map((a: any) => (
                    <tr key={a.id} className="border-b border-[#E2EAF4] hover:bg-[#F4F7FC]/50 transition-colors">
                      <td className="px-5 py-3">
                        <Link href={`/assets/${a.asset_id}`}
                          className="text-sm font-mono text-[#7B5BF2] hover:text-[#6A4AE0]">
                          {a.serial_number}
                        </Link>
                      </td>
                      <td className="px-5 py-3">
                        <div className="text-sm text-[#2F2E2E]">{a.product_name}</div>
                        <div className="text-xs text-[#A0A0A8] font-mono">{a.product_sku}</div>
                      </td>
                      <td className="px-5 py-3">
                        <span className="text-xs px-2 py-0.5 rounded-full bg-[#EDE9FE] text-[#6D28D9]">
                          {a.campaign_role}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span className={`text-xs font-medium ${
                          a.status === 'IN_STOCK' ? 'text-emerald-600' :
                          a.status === 'SOLD'     ? 'text-blue-600' :
                          a.status === 'ACTIVE'   ? 'text-cyan-600' : 'text-[#808085]'
                        }`}>{a.status}</span>
                      </td>
                      <td className="px-5 py-3">
                        <button onClick={() => handleRemoveAsset(a.asset_id, a.serial_number)}
                          className="text-xs text-[#A0A0A8] hover:text-red-500 transition-colors">
                          Quitar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Tab: Rewards */}
      {tab === 'rewards' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => setShowNewReward(true)}
              className="text-sm font-medium text-white px-4 py-2 rounded-lg transition-colors"
              style={{ backgroundColor: '#7B5BF2' }}>
              + Nuevo reward
            </button>
          </div>

          {showNewReward && (
            <div className="bg-white border border-[#D8E2F0] rounded-xl p-5 space-y-4">
              <div className="text-sm font-medium text-[#2F2E2E]">Nuevo reward</div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#808085] mb-1.5">Nombre</label>
                  <input className={inputClass} value={rewardForm.name}
                    onChange={e => setRewardForm(p => ({ ...p, name: e.target.value }))}
                    placeholder="Certificado de finisher" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#808085] mb-1.5">Tipo</label>
                  <select className={selectClass} value={rewardForm.rewardType}
                    onChange={e => setRewardForm(p => ({ ...p, rewardType: e.target.value }))}>
                    {REWARD_TYPES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#808085] mb-1.5">Descripción</label>
                <textarea className={`${inputClass} resize-none`} rows={2}
                  value={rewardForm.description}
                  onChange={e => setRewardForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="Descripción del reward que verá el usuario al escanearlo..." />
              </div>

              <div className="flex gap-3">
                <button onClick={() => setShowNewReward(false)}
                  className="flex-1 py-2 rounded-lg text-sm border border-[#D8E2F0] text-[#4A4A50] hover:bg-[#F4F7FC] transition-colors">
                  Cancelar
                </button>
                <button onClick={handleCreateReward}
                  disabled={!rewardForm.name.trim()}
                  className="flex-1 py-2 rounded-lg text-sm text-white font-medium disabled:opacity-40 transition-colors"
                  style={{ backgroundColor: '#7B5BF2' }}>
                  Crear reward
                </button>
              </div>
            </div>
          )}

          {campaign.rewards.length === 0 ? (
            <div className="bg-white border border-[#D8E2F0] rounded-xl text-center py-12 text-sm text-[#A0A0A8]">
              Sin rewards. Creá uno para que se active cuando alguien escanee un asset.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              {campaign.rewards.map((r: any) => {
                const rType = REWARD_TYPES.find(t => t.value === r.reward_type)
                return (
                  <div key={r.id} className="bg-white border border-[#D8E2F0] rounded-xl p-5">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <div className="text-sm font-medium text-[#2F2E2E]">{r.name}</div>
                        <span className={`text-xs px-2 py-0.5 rounded-full mt-1 inline-block ${rType?.color ?? 'text-[#808085] bg-[#F4F7FC]'}`}>
                          {rType?.label ?? r.reward_type}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className={`text-xs font-medium ${r.active ? 'text-emerald-600' : 'text-[#A0A0A8]'}`}>
                          {r.active ? 'Activo' : 'Inactivo'}
                        </span>
                        <button onClick={() => handleDeleteReward(r.id, r.name)}
                          className="text-xs text-[#A0A0A8] hover:text-red-500 transition-colors">
                          ×
                        </button>
                      </div>
                    </div>
                    {r.description && (
                      <p className="text-xs text-[#808085] mt-2">{r.description}</p>
                    )}
                    <div className="text-xs text-[#A0A0A8] mt-3">
                      {r.claim_count} veces reclamado
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab: Activity */}
      {tab === 'activity' && (
        <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden">
          {campaign.recentEngagement.length === 0 ? (
            <div className="text-center py-12 text-sm text-[#A0A0A8]">
              Sin actividad registrada aún
            </div>
          ) : (
            <div className="divide-y divide-[#E2EAF4]">
              {campaign.recentEngagement.map((e: any, i: number) => (
                <div key={i} className="flex items-center gap-4 px-5 py-3">
                  <div className="w-8 h-8 rounded-lg bg-[#EDE9FE] flex items-center justify-center text-sm flex-shrink-0">
                    {e.channel === 'NFC' ? '📱' : e.channel === 'QR' ? '▦' : '◎'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-[#2F2E2E]">{e.event_type}</span>
                      <span className="text-xs text-[#7B5BF2]">{e.channel}</span>
                    </div>
                    <div className="text-xs text-[#808085]">
                      {e.product_name} · {e.serial_number}
                      {e.party_name && <span> · {e.party_name}</span>}
                    </div>
                  </div>
                  <span className="text-xs text-[#A0A0A8] flex-shrink-0">
                    {new Date(e.created_at).toLocaleString('es-AR', {
                      day: '2-digit', month: '2-digit',
                      hour: '2-digit', minute: '2-digit'
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
