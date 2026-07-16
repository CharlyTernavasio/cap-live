'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ordersApi, api } from '@/lib/api'
import { useToast } from '@/components/ui/Toast'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import Link from 'next/link'

const statusColor: Record<string, string> = {
  DRAFT:      'text-[#808085] bg-[#F4F7FC] border-[#D8E2F0]',
  CONFIRMED:  'text-blue-400 bg-blue-500/10 border-blue-500/20',
  PROCESSING: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
  SHIPPED:    'text-[#7B5BF2] bg-[#7B5BF2]/10 border-[#7B5BF2]/20',
  DELIVERED:  'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  CANCELLED:  'text-red-400 bg-red-500/10 border-red-500/20',
}

const channelColor: Record<string, string> = {
  RETAIL:    'text-pink-400 bg-pink-500/10',
  WHOLESALE: 'text-violet-400 bg-violet-500/10',
  ONLINE:    'text-cyan-400 bg-cyan-500/10',
  INTERNAL:  'text-[#808085] bg-[#F4F7FC]',
}

const STATUS_FLOW: Record<string, string[]> = {
  DRAFT:      ['CONFIRMED', 'CANCELLED'],
  CONFIRMED:  ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED:    ['DELIVERED'],
  DELIVERED:  [],
  CANCELLED:  [],
}

const invoiceLabel: Record<string, string> = {
  A: 'Factura A', B: 'Factura B', C: 'Factura C',
  E: 'Factura E', NONE: 'Sin factura',
}

export default function OrderDetailPage() {
  const { id }    = useParams()
  const router    = useRouter()
  const toast     = useToast()
  const confirm   = useConfirm()
  const [order, setOrder]     = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [assets, setAssets]   = useState<any[]>([])
  const [allAssets, setAllAssets] = useState<any[]>([])
  const [showAssignAssets, setShowAssignAssets] = useState(false)
  const [selectedAssets, setSelectedAssets]     = useState<string[]>([])
  const [assigning, setAssigning] = useState(false)

  function loadOrder() {
    if (!id) return
    ordersApi.get(id as string)
      .then(o => { setOrder(o); setLoading(false) })
      .catch(() => setLoading(false))
  }

  useEffect(() => { loadOrder() }, [id])

  async function handleStatusChange(newStatus: string) {
    const ok = await confirm({
      title:   `Cambiar estado a ${newStatus}`,
      message: `¿Confirmás el cambio de estado de la orden ${order.order_number}?`,
      variant: newStatus === 'CANCELLED' ? 'danger' : 'info',
      confirmLabel: newStatus === 'CANCELLED' ? 'Cancelar orden' : 'Confirmar',
    })
    if (!ok) return
    try {
      await ordersApi.updateStatus(id as string, newStatus)
      toast.success('Estado actualizado', `Orden ${order.order_number} → ${newStatus}`)
      loadOrder()
    } catch (e: any) {
      toast.error('Error', e.message)
    }
  }

  async function loadAssetsForAssignment() {
    // Load IN_STOCK assets for products in this order
    const productIds = order.items.map((i: any) => i.product_id)
    const all = await api.assets.list({ status: 'IN_STOCK' })
    const filtered = all.filter((a: any) => productIds.includes(a.product_id))
    // Exclude already assigned
    const assignedIds = order.assets.map((a: any) => a.asset_id)
    setAllAssets(filtered.filter((a: any) => !assignedIds.includes(a.id)))
    setShowAssignAssets(true)
  }

  async function handleAssignAssets() {
    if (!selectedAssets.length) return
    setAssigning(true)
    try {
      const result = await ordersApi.assignAssets(id as string, selectedAssets)
      toast.success('Assets asignados', `${result.assigned} assets asignados a la orden`)
      setShowAssignAssets(false)
      setSelectedAssets([])
      loadOrder()
    } catch (e: any) {
      toast.error('Error', e.message)
    }
    setAssigning(false)
  }

  function toggleAsset(assetId: string) {
    setSelectedAssets(prev =>
      prev.includes(assetId) ? prev.filter(a => a !== assetId) : [...prev, assetId]
    )
  }

  if (loading) return <div className="flex items-center justify-center h-full"><div className="text-[#A0A0A8] text-sm">Cargando...</div></div>
  if (!order)  return <div className="flex items-center justify-center h-full"><div className="text-[#A0A0A8] text-sm">Orden no encontrada</div></div>

  const nextStatuses = STATUS_FLOW[order.status] ?? []

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <button onClick={() => router.back()}
        className="text-xs text-[#A0A0A8] hover:text-[#808085] mb-6 flex items-center gap-1 transition-colors">
        ← Volver a órdenes
      </button>

      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl font-semibold text-[#2F2E2E] font-mono">{order.order_number}</h1>
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${statusColor[order.status] ?? ''}`}>
              {order.status}
            </span>
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${channelColor[order.channel] ?? ''}`}>
              {order.channel}
            </span>
          </div>
          <div className="text-xs text-[#A0A0A8]">
            Creada el {new Date(order.created_at).toLocaleString('es-AR')}
          </div>
        </div>

        {/* Status actions */}
        <div className="flex gap-2">
          {nextStatuses.map(s => (
            <button key={s} onClick={() => handleStatusChange(s)}
              className={`text-xs font-medium px-3 py-2 rounded-lg transition-colors ${
                s === 'CANCELLED'
                  ? 'bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-500/20'
                  : 'bg-[#7B5BF2] hover:bg-[#7B5BF2] text-white'
              }`}>
              {s === 'CONFIRMED'  && '✓ Confirmar'}
              {s === 'PROCESSING' && '⟳ Procesar'}
              {s === 'SHIPPED'    && '📦 Despachar'}
              {s === 'DELIVERED'  && '✓ Entregado'}
              {s === 'CANCELLED'  && '✕ Cancelar'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">

        {/* Left — client + fiscal */}
        <div className="space-y-4">

          {/* Cliente */}
          <div className="bg-white border border-[#D8E2F0] rounded-xl p-5">
            <div className="text-xs font-medium text-[#808085] mb-3">Cliente</div>
            {order.party_name ? (
              <>
                <div className="text-sm font-medium text-[#2F2E2E]">{order.party_name}</div>
                {order.legal_name && <div className="text-xs text-[#808085] mt-1">{order.legal_name}</div>}
                {order.party_email && <div className="text-xs text-[#A0A0A8] mt-1">{order.party_email}</div>}
              </>
            ) : (
              <div className="text-sm text-[#A0A0A8]">Sin cliente asignado</div>
            )}
          </div>

          {/* Datos fiscales */}
          {(order.tax_id || order.tax_condition) && (
            <div className="bg-white border border-[#D8E2F0] rounded-xl p-5">
              <div className="text-xs font-medium text-[#808085] mb-3">Datos fiscales</div>
              <div className="space-y-2">
                {order.tax_id && (
                  <div className="flex justify-between">
                    <span className="text-xs text-[#A0A0A8]">CUIT</span>
                    <span className="text-xs font-mono text-[#4A4A50]">{order.tax_id}</span>
                  </div>
                )}
                {order.tax_condition && (
                  <div className="flex justify-between">
                    <span className="text-xs text-[#A0A0A8]">Condición IVA</span>
                    <span className="text-xs text-[#4A4A50]">{order.tax_condition}</span>
                  </div>
                )}
                {order.tax_address && (
                  <div className="flex justify-between">
                    <span className="text-xs text-[#A0A0A8]">Domicilio</span>
                    <span className="text-xs text-[#808085] text-right max-w-32">{order.tax_address}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Comprobante y totales */}
          <div className="bg-white border border-[#D8E2F0] rounded-xl p-5">
            <div className="text-xs font-medium text-[#808085] mb-3">Comprobante</div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-xs text-[#A0A0A8]">Tipo</span>
                <span className="text-xs text-[#7B5BF2] font-medium">{invoiceLabel[order.invoice_type]}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-[#A0A0A8]">Neto</span>
                <span className="text-xs text-[#4A4A50]">$ {Number(order.net_amount).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
              </div>
              {order.tax_amount > 0 && (
                <div className="flex justify-between">
                  <span className="text-xs text-[#A0A0A8]">IVA 21%</span>
                  <span className="text-xs text-[#4A4A50]">$ {Number(order.tax_amount).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#D8E2F0] pt-2">
                <span className="text-xs font-semibold text-[#4A4A50]">Total</span>
                <span className="text-sm font-semibold text-emerald-400">$ {Number(order.total_amount).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>

          {/* Ubicación y notas */}
          {(order.location_name || order.sale_notes) && (
            <div className="bg-white border border-[#D8E2F0] rounded-xl p-5">
              {order.location_name && (
                <div className="mb-3">
                  <div className="text-xs font-medium text-[#808085] mb-1">Punto de entrega</div>
                  <div className="text-sm text-[#4A4A50]">{order.location_name}</div>
                </div>
              )}
              {order.sale_notes && (
                <div>
                  <div className="text-xs font-medium text-[#808085] mb-1">Notas</div>
                  <div className="text-xs text-[#808085]">{order.sale_notes}</div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right — items + assets */}
        <div className="col-span-2 space-y-4">

          {/* Items */}
          <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden">
            <div className="px-5 py-3 border-b border-[#D8E2F0]">
              <span className="text-sm font-medium text-[#4A4A50]">Productos</span>
            </div>
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#D8E2F0]">
                  <th className="text-left px-5 py-2 text-xs font-medium text-[#808085]">Producto</th>
                  <th className="text-right px-5 py-2 text-xs font-medium text-[#808085]">Cant.</th>
                  <th className="text-right px-5 py-2 text-xs font-medium text-[#808085]">Precio unit.</th>
                  <th className="text-right px-5 py-2 text-xs font-medium text-[#808085]">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item: any) => (
                  <tr key={item.id} className="border-b border-[#E2EAF4]">
                    <td className="px-5 py-3">
                      <div className="text-sm text-[#4A4A50]">{item.product_name}</div>
                      <div className="text-xs text-[#A0A0A8] font-mono">{item.product_sku}</div>
                    </td>
                    <td className="px-5 py-3 text-right text-sm text-[#4A4A50]">{item.quantity}</td>
                    <td className="px-5 py-3 text-right text-sm text-[#4A4A50]">
                      $ {Number(item.unit_price).toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-5 py-3 text-right text-sm text-[#2F2E2E] font-medium">
                      $ {Number(item.subtotal).toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Assets asignados */}
          <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-[#D8E2F0]">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-[#4A4A50]">Assets asignados</span>
                <span className="text-xs text-[#A0A0A8] bg-[#F4F7FC] px-2 py-0.5 rounded">
                  {order.assets.length}
                </span>
              </div>
              {order.status !== 'CANCELLED' && order.status !== 'DELIVERED' && (
                <button onClick={loadAssetsForAssignment}
                  className="text-xs text-[#7B5BF2] hover:text-[#9B7BFF] transition-colors">
                  + Asignar assets
                </button>
              )}
            </div>

            {order.assets.length === 0 ? (
              <div className="text-center py-8 text-[#A0A0A8] text-sm">
                Sin assets asignados — hacé click en "Asignar assets" para vincular unidades físicas
              </div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[#D8E2F0]">
                    <th className="text-left px-5 py-2 text-xs font-medium text-[#808085]">Serial</th>
                    <th className="text-left px-5 py-2 text-xs font-medium text-[#808085]">Producto</th>
                    <th className="text-left px-5 py-2 text-xs font-medium text-[#808085]">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {order.assets.map((a: any) => (
                    <tr key={a.id} className="border-b border-[#E2EAF4] hover:bg-[#F4F7FC]/50 transition-colors">
                      <td className="px-5 py-3">
                        <Link href={`/assets/${a.asset_id}`}
                          className="text-sm font-mono text-[#7B5BF2] hover:text-[#9B7BFF]">
                          {a.serial_number}
                        </Link>
                      </td>
                      <td className="px-5 py-3">
                        <div className="text-sm text-[#4A4A50]">{a.product_name}</div>
                        <div className="text-xs text-[#A0A0A8] font-mono">{a.product_sku}</div>
                      </td>
                      <td className="px-5 py-3">
                        <span className="text-xs text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded">{a.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Asset assignment panel */}
          {showAssignAssets && (
            <div className="bg-white border border-[#7B5BF2]/30 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="text-sm font-medium text-[#4A4A50]">
                  Seleccioná assets para asignar
                  {selectedAssets.length > 0 && (
                    <span className="ml-2 text-xs text-[#7B5BF2]">({selectedAssets.length} seleccionados)</span>
                  )}
                </div>
                <button onClick={() => { setShowAssignAssets(false); setSelectedAssets([]) }}
                  className="text-xs text-[#A0A0A8] hover:text-[#808085]">Cancelar</button>
              </div>

              {allAssets.length === 0 ? (
                <div className="text-xs text-[#A0A0A8] text-center py-4">
                  No hay assets disponibles en stock para los productos de esta orden
                </div>
              ) : (
                <>
                  <div className="space-y-1 max-h-48 overflow-auto mb-4">
                    {allAssets.map((a: any) => (
                      <label key={a.id}
                        className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[#F4F7FC] cursor-pointer">
                        <input type="checkbox" checked={selectedAssets.includes(a.id)}
                          onChange={() => toggleAsset(a.id)} className="accent-indigo-500" />
                        <span className="text-xs font-mono text-[#7B5BF2]">{a.serial_number}</span>
                        <span className="text-xs text-[#808085]">{a.product_name}</span>
                        <span className="text-xs text-[#A0A0A8] ml-auto">{a.product_sku}</span>
                      </label>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setSelectedAssets(allAssets.map((a: any) => a.id))}
                      className="text-xs text-[#808085] hover:text-[#4A4A50] transition-colors">
                      Seleccionar todos
                    </button>
                    <button onClick={handleAssignAssets}
                      disabled={!selectedAssets.length || assigning}
                      className="ml-auto bg-[#7B5BF2] hover:bg-[#7B5BF2] disabled:opacity-40 text-white text-xs font-medium px-4 py-2 rounded-lg transition-colors">
                      {assigning ? 'Asignando...' : `Asignar ${selectedAssets.length} assets`}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
