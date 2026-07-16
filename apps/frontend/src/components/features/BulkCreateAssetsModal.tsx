'use client'
import { useState, useEffect } from 'react'
import { Modal } from '@/components/ui/Modal'
import { FormField, inputClass, selectClass, SubmitRow } from '@/components/ui/FormField'
import { api } from '@/lib/api'
import { useToast } from '@/components/ui/Toast'

interface Props {
  open:      boolean
  onClose:   () => void
  product:   any
  onCreated: (result: any) => void
}

const IDENTIFIER_TYPES = [
  { tech: 'RFID', type: 'RFID_EPC', label: 'RFID EPC',    placeholder: 'E2801170000002' },
  { tech: 'NFC',  type: 'NFC_UID',  label: 'NFC UID',     placeholder: '04AABBCC'       },
  { tech: 'QR',   type: 'QR_CODE',  label: 'QR Code',     placeholder: 'https://cap.demo/a/' },
  { tech: 'NONE', type: 'NONE',     label: 'Sin identifier (asignar después)', placeholder: '' },
]

export function BulkCreateAssetsModal({ open, onClose, product, onCreated }: Props) {
  const toast = useToast()
  const [loading, setLoading]     = useState(false)
  const [locations, setLocations] = useState<any[]>([])
  const [result, setResult]       = useState<any>(null)
  const [idType, setIdType]       = useState(IDENTIFIER_TYPES[0])

  const [form, setForm] = useState({
    quantity:          10,
    locationId:        '',
    serialPrefix:      '',
    identifierPrefix:  '',
    status:            'CREATED',
  })

  useEffect(() => {
    if (!open) return
    api.locations.list().then(setLocations)
    setResult(null)
    setForm(p => ({ ...p, serialPrefix: product?.sku ?? '', identifierPrefix: '' }))
  }, [open, product])

  function set(field: string, value: any) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  // Preview de seriales
  const previewCount = Math.min(form.quantity, 3)
  const currentCount = product?.asset_count ?? 0
  const previews = Array.from({ length: previewCount }, (_, i) => {
    const idx = currentCount + i + 1
    return {
      serial:     `${form.serialPrefix || product?.sku}-${String(idx).padStart(4, '0')}`,
      identifier: idType.type !== 'NONE' && form.identifierPrefix
        ? `${form.identifierPrefix}-${String(idx).padStart(6, '0')}`
        : null,
    }
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (form.quantity < 1 || form.quantity > 500) {
      toast.error('Cantidad inválida', 'Entre 1 y 500 unidades')
      return
    }
    setLoading(true)
    try {
      const res = await api.assets.bulkCreate({
        productId:         product.id,
        quantity:          form.quantity,
        identifierType:    idType.type !== 'NONE' ? idType.type : 'RFID_EPC',
        technology:        idType.tech  !== 'NONE' ? idType.tech : 'RFID',
        locationId:        form.locationId       || undefined,
        serialPrefix:      form.serialPrefix     || undefined,
        identifierPrefix:  idType.type !== 'NONE' && form.identifierPrefix
          ? form.identifierPrefix : undefined,
      })
      setResult(res)
      onCreated(res)
    } catch (e: any) {
      toast.error('Error al crear assets', e.message)
    }
    setLoading(false)
  }

  return (
    <Modal open={open} onClose={onClose} title={`Crear assets en lote — ${product?.sku}`} size="md">
      {result ? (
        // Success screen
        <div className="space-y-4">
          <div className="text-center py-4">
            <div className="text-4xl mb-3">✓</div>
            <div className="text-lg font-semibold text-emerald-400">{result.created} assets creados</div>
            <div className="text-sm text-[#808085] mt-1">{result.productName}</div>
          </div>

          <div className="bg-[#F4F7FC] rounded-xl p-4 space-y-2">
            <div className="text-xs font-medium text-[#808085] mb-2">Primeros assets creados:</div>
            {result.assets.slice(0, 5).map((a: any) => (
              <div key={a.id} className="flex items-center justify-between">
                <span className="text-xs font-mono text-[#7B5BF2]">{a.serial_number}</span>
                <span className="text-xs text-[#A0A0A8]">{a.status}</span>
              </div>
            ))}
            {result.assets.length > 5 && (
              <div className="text-xs text-[#A0A0A8]">...y {result.assets.length - 5} más</div>
            )}
          </div>

          <button onClick={onClose}
            className="w-full bg-[#7B5BF2] hover:bg-[#7B5BF2] text-white text-sm font-medium py-2.5 rounded-lg transition-colors">
            Cerrar
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">

          {/* Info del producto */}
          <div className="bg-[#F4F7FC] rounded-xl p-4">
            <div className="text-sm font-medium text-[#2F2E2E]">{product?.name}</div>
            <div className="flex items-center gap-4 mt-1">
              <span className="text-xs text-[#A0A0A8] font-mono">{product?.sku}</span>
              <span className="text-xs text-[#A0A0A8]">
                {product?.asset_count ?? 0} assets existentes
              </span>
              {(product?.stock_count ?? 0) > 0 && (
                <span className="text-xs text-emerald-400">
                  {product?.stock_count} en stock
                </span>
              )}
            </div>
          </div>

          {/* Cantidad */}
          <FormField label="Cantidad a crear" required hint="Máximo 500 unidades por lote">
            <div className="flex items-center gap-3">
              <input type="number" min="1" max="500" className={`${inputClass} w-32`}
                value={form.quantity}
                onChange={e => set('quantity', parseInt(e.target.value) || 1)} />
              <div className="flex gap-2">
                {[5, 10, 25, 50, 100].map(n => (
                  <button key={n} type="button" onClick={() => set('quantity', n)}
                    className={`px-2 py-1 rounded text-xs transition-colors ${
                      form.quantity === n
                        ? 'bg-[#7B5BF2] text-white'
                        : 'bg-[#F4F7FC] text-[#808085] hover:text-[#4A4A50]'
                    }`}>{n}</button>
                ))}
              </div>
            </div>
          </FormField>

          {/* Prefix serial */}
          <FormField label="Prefijo del serial" hint="Se generará: PREFIJO-0001, PREFIJO-0002...">
            <input className={inputClass} value={form.serialPrefix}
              onChange={e => set('serialPrefix', e.target.value)}
              placeholder={product?.sku} />
          </FormField>

          {/* Tipo identifier */}
          <FormField label="Tipo de identificador">
            <div className="grid grid-cols-2 gap-2">
              {IDENTIFIER_TYPES.map(t => (
                <button key={t.type} type="button" onClick={() => setIdType(t)}
                  className={`py-2 px-3 rounded-lg text-xs font-medium text-left transition-colors ${
                    idType.type === t.type
                      ? 'bg-[#7B5BF2] text-white'
                      : 'bg-[#F4F7FC] text-[#808085] hover:text-[#4A4A50]'
                  }`}>{t.label}</button>
              ))}
            </div>
          </FormField>

          {/* Prefix identifier */}
          {idType.type !== 'NONE' && (
            <FormField label="Prefijo del identifier" hint="Opcional — se generará: PREFIJO-000001, PREFIJO-000002...">
              <input className={inputClass} value={form.identifierPrefix}
                onChange={e => set('identifierPrefix', e.target.value)}
                placeholder={idType.placeholder} />
            </FormField>
          )}

          {/* Ubicación */}
          <FormField label="Ubicación inicial">
            <select className={selectClass} value={form.locationId}
              onChange={e => set('locationId', e.target.value)}>
              <option value="">Sin ubicación (CREATED)</option>
              {locations.map(l => (
                <option key={l.id} value={l.id}>{l.name} ({l.location_type})</option>
              ))}
            </select>
          </FormField>

          {/* Preview */}
          <div className="bg-[#F4F7FC]/50 rounded-xl p-4">
            <div className="text-xs font-medium text-[#808085] mb-2">
              Preview — primeros {previewCount} de {form.quantity}:
            </div>
            <div className="space-y-1.5">
              {previews.map((p, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-xs font-mono text-[#7B5BF2] w-40 truncate">{p.serial}</span>
                  {p.identifier ? (
                    <span className="text-xs font-mono text-[#808085] truncate">{p.identifier}</span>
                  ) : (
                    <span className="text-xs text-[#B0B0B8] italic">sin identifier</span>
                  )}
                </div>
              ))}
              {form.quantity > 3 && (
                <div className="text-xs text-[#B0B0B8]">
                  ...y {form.quantity - 3} más hasta{' '}
                  <span className="font-mono text-[#A0A0A8]">
                    {form.serialPrefix || product?.sku}-{String(currentCount + form.quantity).padStart(4, '0')}
                  </span>
                </div>
              )}
            </div>
          </div>

          <SubmitRow onCancel={onClose} loading={loading}
            label={`Crear ${form.quantity} asset${form.quantity > 1 ? 's' : ''}`} />
        </form>
      )}
    </Modal>
  )
}
