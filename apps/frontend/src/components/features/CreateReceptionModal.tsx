'use client'
import { useState, useEffect } from 'react'
import { Modal } from '@/components/ui/Modal'
import { FormField, inputClass, selectClass, SubmitRow } from '@/components/ui/FormField'
import { receptionApi, api } from '@/lib/api'
import { useToast } from '@/components/ui/Toast'

interface Props {
  open:      boolean
  onClose:   () => void
  onCreated: (order: any) => void
}

export function CreateReceptionModal({ open, onClose, onCreated }: Props) {
  const toast = useToast()
  const [loading, setLoading]     = useState(false)
  const [products, setProducts]   = useState<any[]>([])
  const [locations, setLocations] = useState<any[]>([])
  const [items, setItems] = useState<{ productId: string; expectedQuantity: number }[]>([
    { productId: '', expectedQuantity: 1 }
  ])
  const [form, setForm] = useState({ supplier: '', locationId: '', notes: '' })

  useEffect(() => {
    if (!open) return
    Promise.all([api.products.list(), api.locations.list()])
      .then(([p, l]) => { setProducts(p); setLocations(l) })
  }, [open])

  const usedProductIds = items.map(i => i.productId).filter(Boolean)

  function availableProducts(idx: number) {
    const current = items[idx].productId
    return products.filter(p => !usedProductIds.includes(p.id) || p.id === current)
  }

  function addItem() {
    if (usedProductIds.filter(Boolean).length >= products.length) return
    setItems(prev => [...prev, { productId: '', expectedQuantity: 1 }])
  }

  function removeItem(i: number) {
    if (items.length === 1) return
    setItems(prev => prev.filter((_, idx) => idx !== i))
  }

  function setItem(i: number, field: string, value: any) {
    setItems(prev => prev.map((item, idx) => idx === i ? { ...item, [field]: value } : item))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const validItems = items.filter(i => i.productId)
    if (!validItems.length) { toast.error('Error', 'Agregá al menos un producto'); return }
    setLoading(true)
    try {
      const order = await receptionApi.create({
        supplier:   form.supplier   || undefined,
        locationId: form.locationId || undefined,
        notes:      form.notes      || undefined,
        items:      validItems,
      })
      onCreated(order)
      onClose()
      setItems([{ productId: '', expectedQuantity: 1 }])
      setForm({ supplier: '', locationId: '', notes: '' })
    } catch (e: any) {
      toast.error('Error', e.message)
    }
    setLoading(false)
  }

  return (
    <Modal open={open} onClose={onClose} title="Nueva recepción de mercadería" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">

        <div className="grid grid-cols-2 gap-4">
          <FormField label="Proveedor">
            <input className={inputClass} value={form.supplier}
              onChange={e => setForm(p => ({ ...p, supplier: e.target.value }))}
              placeholder="Nombre del proveedor" />
          </FormField>
          <FormField label="Depósito destino" hint="Dónde se guarda la mercadería">
            <select className={selectClass} value={form.locationId}
              onChange={e => setForm(p => ({ ...p, locationId: e.target.value }))}>
              <option value="">Seleccioná ubicación</option>
              {locations.map(l => <option key={l.id} value={l.id}>{l.name} ({l.location_type})</option>)}
            </select>
          </FormField>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-medium text-[#808085]">Productos esperados</label>
            <button type="button" onClick={addItem}
              disabled={usedProductIds.filter(Boolean).length >= products.length}
              className="text-xs text-[#7B5BF2] hover:text-[#9B7BFF] disabled:opacity-40 transition-colors">
              + Agregar producto
            </button>
          </div>
          <div className="space-y-2">
            {items.map((item, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 items-end">
                <div className="col-span-8">
                  {i === 0 && <label className="block text-xs text-[#A0A0A8] mb-1">Producto</label>}
                  <select className={selectClass} value={item.productId}
                    onChange={e => setItem(i, 'productId', e.target.value)}>
                    <option value="">Seleccioná...</option>
                    {availableProducts(i).map(p => (
                      <option key={p.id} value={p.id}>{p.name} — {p.sku}</option>
                    ))}
                  </select>
                </div>
                <div className="col-span-3">
                  {i === 0 && <label className="block text-xs text-[#A0A0A8] mb-1">Cant. esperada</label>}
                  <input type="number" min="1" className={inputClass}
                    value={item.expectedQuantity}
                    onChange={e => setItem(i, 'expectedQuantity', parseInt(e.target.value) || 1)} />
                </div>
                <div className="col-span-1 flex justify-center">
                  {items.length > 1 && (
                    <button type="button" onClick={() => removeItem(i)}
                      className="text-[#A0A0A8] hover:text-red-400 transition-colors">×</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <FormField label="Notas">
          <textarea className={`${inputClass} resize-none`} rows={2}
            value={form.notes}
            onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
            placeholder="Nro. de remito, condiciones, observaciones..." />
        </FormField>

        <SubmitRow onCancel={onClose} loading={loading} label="Crear recepción" />
      </form>
    </Modal>
  )
}
