'use client'
import { useState, useEffect } from 'react'
import { Modal } from '@/components/ui/Modal'
import { FormField, inputClass, selectClass, SubmitRow } from '@/components/ui/FormField'
import { ordersApi, api } from '@/lib/api'
import { useToast } from '@/components/ui/Toast'
import { COUNTRIES } from '@/lib/countries'

interface Props {
  open:      boolean
  onClose:   () => void
  onCreated: (order: any) => void
}

const TAX_CONDITIONS = [
  { value: 'CONSUMIDOR_FINAL',      label: 'Consumidor Final',      invoice: 'B' },
  { value: 'RESPONSABLE_INSCRIPTO', label: 'Responsable Inscripto', invoice: 'A' },
  { value: 'MONOTRIBUTISTA',        label: 'Monotributista',        invoice: 'B' },
  { value: 'EXENTO',                label: 'Exento',                invoice: 'B' },
  { value: 'EXTERIOR',              label: 'Exterior',              invoice: 'E' },
]

const CHANNELS = [
  { value: 'RETAIL',    label: '🛍 Minorista' },
  { value: 'WHOLESALE', label: '📦 Mayorista' },
  { value: 'ONLINE',    label: '🌐 Online' },
  { value: 'INTERNAL',  label: '🏭 Interno' },
]

// Tipos de cliente por canal
const PARTY_TYPES_BY_CHANNEL: Record<string, { value: string; label: string }[]> = {
  RETAIL:    [{ value: 'CUSTOMER', label: 'Cliente final' }, { value: 'FAN', label: 'Fan' }, { value: 'ATHLETE', label: 'Atleta' }, { value: 'STAFF', label: 'Staff' }],
  WHOLESALE: [{ value: 'ORGANIZATION', label: 'Empresa / Organización' }, { value: 'CUSTOMER', label: 'Cliente' }],
  ONLINE:    [{ value: 'CUSTOMER', label: 'Cliente final' }, { value: 'ORGANIZATION', label: 'Empresa' }],
  INTERNAL:  [{ value: 'ORGANIZATION', label: 'Organización' }, { value: 'STAFF', label: 'Staff' }],
}

export function CreateOrderModal({ open, onClose, onCreated }: Props) {
  const toast = useToast()
  const [loading, setLoading]     = useState(false)
  const [parties, setParties]     = useState<any[]>([])
  const [locations, setLocations] = useState<any[]>([])
  const [products, setProducts]   = useState<any[]>([])
  const [partyMode, setPartyMode] = useState<'existing' | 'new'>('existing')
  const [partySearch, setPartySearch] = useState('')
  const [items, setItems] = useState<{ productId: string; quantity: number; unitPrice: string }[]>([
    { productId: '', quantity: 1, unitPrice: '' }
  ])

  const [form, setForm] = useState({
    partyId:     '',
    channel:     'WHOLESALE',
    locationId:  '',
    notes:       '',
    saleNotes:   '',
    partyType:   'ORGANIZATION',
    name:        '',
    email:       '',
    phone:       '',
    taxId:       '',
    taxCondition:'RESPONSABLE_INSCRIPTO',
    legalName:   '',
    taxAddress:  '',
    city:        '',
    country:     'Argentina',
    externalRef: '',
  })

  useEffect(() => {
    if (!open) return
    Promise.all([api.parties.list(), api.locations.list(), api.products.list()])
      .then(([p, l, pr]) => { setParties(p); setLocations(l); setProducts(pr) })
  }, [open])

  // Reset partyType when channel changes
  useEffect(() => {
    const types = PARTY_TYPES_BY_CHANNEL[form.channel] ?? []
    if (types.length > 0) set('partyType', types[0].value)
  }, [form.channel])

  function set(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  // IDs de productos ya agregados
  const usedProductIds = items.map(i => i.productId).filter(Boolean)

  // Productos disponibles para agregar (los que no están en la orden aún)
  function availableProducts(currentIdx: number) {
    const currentId = items[currentIdx].productId
    return products.filter(p =>
      !usedProductIds.includes(p.id) || p.id === currentId
    )
  }

  function addItem() {
    // Solo permite agregar si quedan productos disponibles
    if (usedProductIds.filter(Boolean).length >= products.length) return
    setItems(prev => [...prev, { productId: '', quantity: 1, unitPrice: '' }])
  }

  function removeItem(i: number) {
    if (items.length === 1) return
    setItems(prev => prev.filter((_, idx) => idx !== i))
  }

  function setItem(i: number, field: string, value: string) {
    setItems(prev => prev.map((item, idx) => idx === i ? { ...item, [field]: value } : item))
  }

  function handleProductChange(i: number, productId: string) {
    const product = products.find(p => p.id === productId)
    setItems(prev => prev.map((item, idx) =>
      idx === i ? {
        ...item,
        productId,
        unitPrice: product?.sale_price ? String(product.sale_price) : '',
      } : item
    ))
  }

  function handleQuantityChange(i: number, value: string) {
    const product  = products.find(p => p.id === items[i].productId)
    const maxStock = product?.stock_count ?? 999
    const qty      = Math.min(Math.max(1, parseInt(value) || 1), maxStock)
    setItem(i, 'quantity', String(qty))
  }

  const partyTypes = PARTY_TYPES_BY_CHANNEL[form.channel] ?? PARTY_TYPES_BY_CHANNEL.RETAIL

  const selectedCondition = TAX_CONDITIONS.find(t => t.value === form.taxCondition)
  const invoiceType = partyMode === 'new'
    ? selectedCondition?.invoice ?? 'B'
    : (() => {
        const p = parties.find(x => x.id === form.partyId)
        return TAX_CONDITIONS.find(t => t.value === p?.tax_condition)?.invoice ?? 'B'
      })()

  const subtotal = items.reduce((sum, i) => sum + (parseFloat(i.unitPrice) || 0) * i.quantity, 0)
  const iva      = invoiceType === 'A' ? subtotal * 0.21 : 0
  const total    = subtotal + iva

  const filteredParties = parties.filter(p => {
    const matchSearch = partySearch === '' ||
      p.name.toLowerCase().includes(partySearch.toLowerCase()) ||
      (p.tax_id ?? '').includes(partySearch) ||
      (p.legal_name ?? '').toLowerCase().includes(partySearch.toLowerCase())

    // Filter parties by channel-appropriate types
    const allowedTypes = partyTypes.map(t => t.value)
    const matchType    = allowedTypes.includes(p.party_type)

    return matchSearch && matchType
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      let partyId = form.partyId

      if (partyMode === 'new') {
        if (!form.name.trim()) throw new Error('El nombre es requerido')
        const party = await api.parties.create({
          partyType:    form.partyType,
          name:         form.name,
          email:        form.email     || undefined,
          phone:        form.phone     || undefined,
          taxId:        form.taxId     || undefined,
          taxCondition: form.taxCondition || undefined,
          legalName:    form.legalName || undefined,
          taxAddress:   form.taxAddress || undefined,
          externalReference: form.externalRef || undefined,
          metadataJson: { city: form.city || undefined, country: form.country || undefined },
        })
        partyId = party.id
      }

      const validItems = items.filter(i => i.productId)
      if (validItems.length === 0) throw new Error('Agregá al menos un producto')

      // Validate stock
      for (const item of validItems) {
        const product = products.find(p => p.id === item.productId)
        if (product && item.quantity > (product.stock_count ?? 0)) {
          throw new Error(`Stock insuficiente para "${product.name}": disponible ${product.stock_count ?? 0}, pedido ${item.quantity}`)
        }
      }

      const order = await ordersApi.create({
        partyId:    partyId   || undefined,
        channel:    form.channel,
        locationId: form.locationId || undefined,
        notes:      form.notes      || undefined,
        saleNotes:  form.saleNotes  || undefined,
        items: validItems.map(i => ({
          productId: i.productId,
          quantity:  i.quantity,
          unitPrice: parseFloat(i.unitPrice) || 0,
        })),
      })

      onCreated(order)
      onClose()
      setItems([{ productId: '', quantity: 1, unitPrice: '' }])
      setForm(prev => ({ ...prev, partyId: '', name: '', email: '', phone: '', taxId: '', legalName: '', taxAddress: '', notes: '', saleNotes: '' }))
    } catch (e: any) {
      toast.error('Error al crear orden', e.message)
    }
    setLoading(false)
  }

  return (
    <Modal open={open} onClose={onClose} title="Nueva orden de venta" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">

        {/* Canal */}
        <FormField label="Canal de venta" required>
          <div className="grid grid-cols-4 gap-2">
            {CHANNELS.map(c => (
              <button key={c.value} type="button" onClick={() => set('channel', c.value)}
                className={`py-2 rounded-lg text-xs font-medium transition-colors ${
                  form.channel === c.value ? 'bg-[#7B5BF2] text-white' : 'bg-[#F4F7FC] text-[#808085] hover:text-[#4A4A50]'
                }`}>{c.label}</button>
            ))}
          </div>
        </FormField>

        {/* Cliente */}
        <div>
          <div className="flex gap-2 mb-3">
            <button type="button" onClick={() => setPartyMode('existing')}
              className={`flex-1 py-2 rounded-lg text-xs font-medium transition-colors ${
                partyMode === 'existing' ? 'bg-[#7B5BF2] text-white' : 'bg-[#F4F7FC] text-[#808085]'
              }`}>Cliente existente</button>
            <button type="button" onClick={() => setPartyMode('new')}
              className={`flex-1 py-2 rounded-lg text-xs font-medium transition-colors ${
                partyMode === 'new' ? 'bg-[#7B5BF2] text-white' : 'bg-[#F4F7FC] text-[#808085]'
              }`}>Nuevo cliente</button>
          </div>

          {partyMode === 'existing' ? (
            <div className="space-y-2">
              <input className={inputClass} placeholder="Buscar por nombre, CUIT o razón social..."
                value={partySearch} onChange={e => setPartySearch(e.target.value)} />
              <select className={selectClass} value={form.partyId} onChange={e => set('partyId', e.target.value)}>
                <option value="">Sin cliente asignado</option>
                {filteredParties.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name}{p.legal_name ? ` — ${p.legal_name}` : ''}{p.tax_id ? ` (${p.tax_id})` : ''}
                  </option>
                ))}
              </select>
              {filteredParties.length === 0 && partySearch && (
                <p className="text-xs text-[#A0A0A8]">
                  No encontrado.{' '}
                  <button type="button" onClick={() => { setPartyMode('new'); set('name', partySearch) }}
                    className="text-[#7B5BF2] hover:text-[#9B7BFF]">Crear nuevo</button>
                </p>
              )}
              {form.partyId && (() => {
                const p = parties.find(x => x.id === form.partyId)
                return p?.tax_condition ? (
                  <div className="flex items-center gap-2 bg-[#F4F7FC] rounded-lg px-3 py-2">
                    <span className="text-xs text-[#808085]">Condición IVA:</span>
                    <span className="text-xs text-[#4A4A50]">{p.tax_condition}</span>
                    <span className="text-xs text-[#7B5BF2] ml-auto">→ Factura {invoiceType}</span>
                  </div>
                ) : null
              })()}
            </div>
          ) : (
            <div className="space-y-3 bg-[#F4F7FC]/50 rounded-xl p-4">
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Tipo de cliente" required>
                  <select className={selectClass} value={form.partyType} onChange={e => set('partyType', e.target.value)}>
                    {partyTypes.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </FormField>
                <FormField label="Nombre / Contacto" required>
                  <input className={inputClass} value={form.name}
                    onChange={e => set('name', e.target.value)} placeholder="Juan Pérez" />
                </FormField>
              </div>
              {(form.channel === 'WHOLESALE' || form.partyType === 'ORGANIZATION') && (
                <FormField label="Razón social">
                  <input className={inputClass} value={form.legalName}
                    onChange={e => set('legalName', e.target.value)} placeholder="Distribuidora XYZ SA" />
                </FormField>
              )}
              <div className="grid grid-cols-2 gap-3">
                <FormField label="CUIT / Tax ID">
                  <input className={inputClass} value={form.taxId}
                    onChange={e => set('taxId', e.target.value)} placeholder="30-12345678-9" />
                </FormField>
                <FormField label="Condición IVA">
                  <select className={selectClass} value={form.taxCondition} onChange={e => set('taxCondition', e.target.value)}>
                    {TAX_CONDITIONS.map(t => (
                      <option key={t.value} value={t.value}>{t.label} → Fact. {t.invoice}</option>
                    ))}
                  </select>
                </FormField>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Email">
                  <input type="email" className={inputClass} value={form.email}
                    onChange={e => set('email', e.target.value)} />
                </FormField>
                <FormField label="Teléfono">
                  <input className={inputClass} value={form.phone}
                    onChange={e => set('phone', e.target.value)} />
                </FormField>
              </div>
              <FormField label="Domicilio fiscal">
                <input className={inputClass} value={form.taxAddress}
                  onChange={e => set('taxAddress', e.target.value)}
                  placeholder="Av. Corrientes 1234, CABA" />
              </FormField>
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Ciudad">
                  <input className={inputClass} value={form.city}
                    onChange={e => set('city', e.target.value)} placeholder="Buenos Aires" />
                </FormField>
                <FormField label="País">
                  <select className={selectClass} value={form.country} onChange={e => set('country', e.target.value)}>
                    {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </FormField>
              </div>
            </div>
          )}
        </div>

        {/* Items */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-medium text-[#808085]">
              Productos <span className="text-[#A0A0A8]">({items.filter(i => i.productId).length} agregados)</span>
            </label>
            <button type="button" onClick={addItem}
              disabled={usedProductIds.filter(Boolean).length >= products.length}
              className="text-xs text-[#7B5BF2] hover:text-[#9B7BFF] disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
              + Agregar producto
            </button>
          </div>

          <div className="space-y-2">
            {items.map((item, i) => {
              const selectedProduct = products.find(p => p.id === item.productId)
              const stockAvailable  = selectedProduct?.stock_count ?? 0
              const stockWarning    = item.productId && item.quantity > stockAvailable
              const available       = availableProducts(i)

              return (
                <div key={i} className="bg-[#F4F7FC]/50 rounded-xl p-3 space-y-2">
                  <div className="grid grid-cols-12 gap-2 items-end">
                    {/* Producto */}
                    <div className="col-span-6">
                      {i === 0 && <label className="block text-xs text-[#A0A0A8] mb-1">Producto</label>}
                      <select className={selectClass} value={item.productId}
                        onChange={e => handleProductChange(i, e.target.value)}>
                        <option value="">Seleccioná...</option>
                        {available.map(p => (
                          <option key={p.id} value={p.id}>
                            {p.name} — {p.sku}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Cantidad */}
                    <div className="col-span-2">
                      {i === 0 && <label className="block text-xs text-[#A0A0A8] mb-1">Cant.</label>}
                      <input type="number" min="1" max={stockAvailable || undefined}
                        className={`${inputClass} ${stockWarning ? 'border-red-500/50' : ''}`}
                        value={item.quantity}
                        onChange={e => handleQuantityChange(i, e.target.value)} />
                    </div>

                    {/* Precio */}
                    <div className="col-span-3">
                      {i === 0 && <label className="block text-xs text-[#A0A0A8] mb-1">Precio unit. $</label>}
                      <input type="number" min="0" step="0.01" className={inputClass}
                        value={item.unitPrice}
                        onChange={e => setItem(i, 'unitPrice', e.target.value)}
                        placeholder="0.00" />
                    </div>

                    {/* Eliminar */}
                    <div className="col-span-1 flex justify-center">
                      {items.length > 1 && (
                        <button type="button" onClick={() => removeItem(i)}
                          className="text-[#A0A0A8] hover:text-red-400 transition-colors">×</button>
                      )}
                    </div>
                  </div>

                  {/* Stock info */}
                  {item.productId && (
                    <div className={`flex items-center gap-2 text-xs px-1 ${stockWarning ? 'text-red-400' : 'text-[#A0A0A8]'}`}>
                      {stockWarning ? (
                        <span>⚠ Stock insuficiente — disponible: {stockAvailable} unidades</span>
                      ) : (
                        <span>
                          Stock disponible: <span className="text-emerald-400">{stockAvailable}</span> unidades
                          {selectedProduct?.sale_price && (
                            <span className="ml-3">Precio venta: <span className="text-[#808085]">$ {Number(selectedProduct.sale_price).toLocaleString('es-AR')}</span></span>
                          )}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Subtotal por línea */}
                  {item.productId && item.unitPrice && (
                    <div className="text-xs text-right text-[#808085]">
                      Subtotal: <span className="text-[#4A4A50]">$ {(parseFloat(item.unitPrice) * item.quantity).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Totales */}
        <div className="bg-[#F4F7FC] rounded-xl p-4 space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-[#808085]">Subtotal neto</span>
            <span className="text-[#4A4A50]">$ {subtotal.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
          </div>
          {iva > 0 && (
            <div className="flex justify-between text-xs">
              <span className="text-[#808085]">IVA 21% (Factura A)</span>
              <span className="text-[#4A4A50]">$ {iva.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
            </div>
          )}
          <div className="flex justify-between text-sm font-semibold border-t border-[#D8E2F0] pt-2">
            <span className="text-[#4A4A50]">Total</span>
            <span className="text-emerald-400">$ {total.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
          </div>
          <div className="text-xs text-[#7B5BF2] text-right">
            Comprobante: Factura {invoiceType}
          </div>
        </div>

        {/* Ubicación y notas */}
        <FormField label="Depósito / Punto de entrega">
          <select className={selectClass} value={form.locationId} onChange={e => set('locationId', e.target.value)}>
            <option value="">Sin ubicación</option>
            {locations.map(l => <option key={l.id} value={l.id}>{l.name} ({l.location_type})</option>)}
          </select>
        </FormField>

        <FormField label="Notas de la orden">
          <textarea className={`${inputClass} resize-none`} rows={2}
            value={form.saleNotes} onChange={e => set('saleNotes', e.target.value)}
            placeholder="Condiciones de entrega, método de pago, observaciones..." />
        </FormField>

        <SubmitRow onCancel={onClose} loading={loading} label="Crear orden" />
      </form>
    </Modal>
  )
}
