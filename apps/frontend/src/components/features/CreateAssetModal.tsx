'use client'
import { useState, useEffect } from 'react'
import { Modal } from '@/components/ui/Modal'
import { FormField, inputClass, selectClass, SubmitRow } from '@/components/ui/FormField'
import { api } from '@/lib/api'
import { useToast } from '@/components/ui/Toast'

interface Props {
  open:       boolean
  onClose:    () => void
  onCreated:  (asset: any) => void
  productId?: string
}

const IDENTIFIER_TYPES = ['RFID_EPC', 'NFC_UID', 'QR_CODE', 'BARCODE', 'SERIAL_NUMBER']

export function CreateAssetModal({ open, onClose, onCreated, productId: defaultProductId }: Props) {
  const toast = useToast()
  const [loading, setLoading]     = useState(false)
  const [products, setProducts]   = useState<any[]>([])
  const [locations, setLocations] = useState<any[]>([])
  const [identifiers, setIdentifiers] = useState([{ type: 'RFID_EPC', value: '' }])
  const [form, setForm] = useState({
    productId:         defaultProductId ?? '',
    serialNumber:      '',
    status:            'CREATED',
    currentLocationId: '',
  })

  useEffect(() => {
    if (!open) return
    Promise.all([api.products.list(), api.locations.list()])
      .then(([p, l]) => { setProducts(p); setLocations(l) })
  }, [open])

  function set(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  function addIdentifier() {
    setIdentifiers(prev => [...prev, { type: 'RFID_EPC', value: '' }])
  }

  function removeIdentifier(i: number) {
    setIdentifiers(prev => prev.filter((_, idx) => idx !== i))
  }

  function setIdentifier(i: number, field: 'type' | 'value', value: string) {
    setIdentifiers(prev => prev.map((id, idx) => idx === i ? { ...id, [field]: value } : id))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const asset = await api.assets.create({
        productId:         form.productId,
        serialNumber:      form.serialNumber      || undefined,
        status:            form.status,
        currentLocationId: form.currentLocationId || undefined,
      })

      for (const id of identifiers.filter(i => i.value.trim())) {
        await api.identifiers.create({
          assetId:         asset.id,
          identifierType:  id.type,
          identifierValue: id.value.trim(),
        })
      }

      onCreated(asset)
      onClose()
      setForm({ productId: defaultProductId ?? '', serialNumber: '', status: 'CREATED', currentLocationId: '' })
      setIdentifiers([{ type: 'RFID_EPC', value: '' }])
    } catch (e: any) {
      toast.error('Error al crear asset', e.message)
    }
    setLoading(false)
  }

  return (
    <Modal open={open} onClose={onClose} title="Crear asset" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Producto" required>
            <select className={selectClass} value={form.productId}
              onChange={e => set('productId', e.target.value)} required>
              <option value="">Seleccioná un producto</option>
              {products.map(p => (
                <option key={p.id} value={p.id}>{p.name} — {p.sku}</option>
              ))}
            </select>
          </FormField>
          <FormField label="Serial number" hint="Opcional — se puede dejar vacío">
            <input className={inputClass} value={form.serialNumber}
              onChange={e => set('serialNumber', e.target.value)} placeholder="PROD-L-0001" />
          </FormField>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <FormField label="Estado inicial">
            <select className={selectClass} value={form.status} onChange={e => set('status', e.target.value)}>
              {['CREATED','IN_STOCK','ASSIGNED','ACTIVE'].map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </FormField>
          <FormField label="Ubicación inicial">
            <select className={selectClass} value={form.currentLocationId}
              onChange={e => set('currentLocationId', e.target.value)}>
              <option value="">Sin ubicación</option>
              {locations.map(l => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </FormField>
        </div>

        {/* Identifiers */}
        <div className="pt-2 border-t border-[#D8E2F0]">
          <div className="flex items-center justify-between mb-3">
            <div className="text-xs font-medium text-[#808085]">Identificadores</div>
            <button type="button" onClick={addIdentifier}
              className="text-xs text-[#7B5BF2] hover:text-[#9B7BFF] transition-colors">
              + Agregar
            </button>
          </div>
          <div className="space-y-2">
            {identifiers.map((id, i) => (
              <div key={i} className="flex gap-2">
                <div className="w-40 flex-shrink-0">
                  {i === 0 && <label className="block text-xs text-[#A0A0A8] mb-1">Tipo</label>}
                  <select className={selectClass} value={id.type}
                    onChange={e => setIdentifier(i, 'type', e.target.value)}>
                    {IDENTIFIER_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="flex-1">
                  {i === 0 && <label className="block text-xs text-[#A0A0A8] mb-1">Valor</label>}
                  <input className={inputClass} value={id.value}
                    onChange={e => setIdentifier(i, 'value', e.target.value)}
                    placeholder="E2801170000002081890ABCD" />
                </div>
                {identifiers.length > 1 && (
                  <div className={i === 0 ? 'mt-5' : ''}>
                    <button type="button" onClick={() => removeIdentifier(i)}
                      className="text-[#A0A0A8] hover:text-red-400 transition-colors px-2">×</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <SubmitRow onCancel={onClose} loading={loading} label="Crear asset" />
      </form>
    </Modal>
  )
}
