'use client'
import { useState, useEffect } from 'react'
import { Modal } from '@/components/ui/Modal'
import { FormField, inputClass, selectClass, SubmitRow } from '@/components/ui/FormField'
import { api } from '@/lib/api'
import { useToast } from '@/components/ui/Toast'
import { COUNTRIES } from '@/lib/countries'

interface Props {
  open:   boolean
  onClose: () => void
  asset:  any
  onSold: () => void
}

const PARTY_TYPES = [
  { value: 'CUSTOMER',     label: 'Cliente final' },
  { value: 'FAN',          label: 'Fan' },
  { value: 'ATHLETE',      label: 'Atleta' },
  { value: 'ORGANIZATION', label: 'Empresa / Organización' },
  { value: 'STAFF',        label: 'Staff' },
]

const DOC_TYPES = ['DNI', 'CUIT', 'CUIL', 'Pasaporte', 'RUT', 'RFC', 'Otro']

export function SellAssetModal({ open, onClose, asset, onSold }: Props) {
  const toast = useToast()
  const [loading, setLoading]     = useState(false)
  const [parties, setParties]     = useState<any[]>([])
  const [locations, setLocations] = useState<any[]>([])
  const [mode, setMode]           = useState<'existing' | 'new'>('existing')
  const [partySearch, setPartySearch] = useState('')

  const [form, setForm] = useState({
    // sale
    partyId:    '',
    locationId: '',
    saleNotes:  '',
    // new party — básicos
    partyType:  'CUSTOMER',
    name:       '',
    email:      '',
    phone:      '',
    // identificación
    docType:    'DNI',
    docNumber:  '',
    externalRef:'',
    // empresa
    company:    '',
    // dirección
    address:    '',
    city:       '',
    country:    'Argentina',
    // notas
    notes:      '',
  })

  useEffect(() => {
    if (!open) return
    Promise.all([api.parties.list(), api.locations.list()])
      .then(([p, l]) => { setParties(p); setLocations(l) })
  }, [open])

  function set(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  const filteredParties = parties.filter(p =>
    partySearch === '' ||
    p.name.toLowerCase().includes(partySearch.toLowerCase()) ||
    (p.email ?? '').toLowerCase().includes(partySearch.toLowerCase()) ||
    (p.external_reference ?? '').toLowerCase().includes(partySearch.toLowerCase())
  )

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      let partyId = form.partyId

      // 1. Crear party nuevo con todos los datos
      if (mode === 'new') {
        if (!form.name.trim()) throw new Error('El nombre es requerido')

        const metadata: Record<string, string> = {}
        if (form.docType && form.docNumber) {
          metadata.docType   = form.docType
          metadata.docNumber = form.docNumber
        }
        if (form.company)  metadata.company  = form.company
        if (form.address)  metadata.address  = form.address
        if (form.city)     metadata.city     = form.city
        if (form.country)  metadata.country  = form.country
        if (form.notes)    metadata.notes    = form.notes

        const party = await api.parties.create({
          partyType:         form.partyType,
          name:              form.name.trim(),
          email:             form.email      || undefined,
          phone:             form.phone      || undefined,
          externalReference: form.externalRef || undefined,
          metadataJson:      Object.keys(metadata).length > 0 ? metadata : undefined,
        })
        partyId = party.id
      }

      if (!partyId) throw new Error('Seleccioná o creá un cliente')

      // 2. Cambiar status a SOLD
      await api.assets.update(asset.id, {
        status:            'SOLD',
        currentLocationId: form.locationId || undefined,
      })

      // 3. Asignar ownership → OWNER
      await api.ownership.assign({
        assetId:       asset.id,
        partyId,
        ownershipType: 'OWNER',
      })

      // 4. Registrar read event MANUAL
      await api.readEvents.process({
        technology:      'MANUAL',
        identifierType:  'SERIAL_NUMBER',
        identifierValue: asset.serial_number ?? asset.id,
        sourceId:        'MANUAL_UI',
        locationId:      form.locationId || undefined,
        rawPayload: {
          action:   'SOLD',
          partyId,
          notes:    form.saleNotes || undefined,
          manual:   true,
        },
      })

      toast.success('Venta registrada', `${asset.serial_number} vendido correctamente`)
      onSold()
      onClose()
    } catch (e: any) {
      toast.error('Error al registrar venta', e.message)
    }
    setLoading(false)
  }

  return (
    <Modal open={open} onClose={onClose} title={`Registrar venta — ${asset?.serial_number}`} size="md">
      <form onSubmit={handleSubmit} className="space-y-4">

        {/* Asset info */}
        <div className="bg-[#F4F7FC] rounded-xl p-4">
          <div className="text-sm font-medium text-[#2F2E2E]">{asset?.product_name}</div>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-xs text-[#808085] font-mono">{asset?.serial_number}</span>
            {asset?.product_sku && <span className="text-xs text-[#A0A0A8]">{asset.product_sku}</span>}
          </div>
        </div>

        {/* Modo: cliente existente o nuevo */}
        <div className="flex gap-2">
          <button type="button" onClick={() => setMode('existing')}
            className={`flex-1 py-2 rounded-lg text-xs font-medium transition-colors ${
              mode === 'existing' ? 'bg-[#7B5BF2] text-white' : 'bg-[#F4F7FC] text-[#808085] hover:text-[#4A4A50]'
            }`}>Cliente existente</button>
          <button type="button" onClick={() => setMode('new')}
            className={`flex-1 py-2 rounded-lg text-xs font-medium transition-colors ${
              mode === 'new' ? 'bg-[#7B5BF2] text-white' : 'bg-[#F4F7FC] text-[#808085] hover:text-[#4A4A50]'
            }`}>Nuevo cliente</button>
        </div>

        {/* Cliente existente */}
        {mode === 'existing' && (
          <div className="space-y-2">
            <input
              className={inputClass}
              placeholder="Buscar por nombre, email o referencia..."
              value={partySearch}
              onChange={e => setPartySearch(e.target.value)}
            />
            <select className={selectClass} value={form.partyId}
              onChange={e => set('partyId', e.target.value)} required={mode === 'existing'}>
              <option value="">Seleccioná cliente...</option>
              {filteredParties.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} — {p.party_type}{p.email ? ` (${p.email})` : ''}
                </option>
              ))}
            </select>
            {filteredParties.length === 0 && partySearch && (
              <p className="text-xs text-[#A0A0A8]">
                No encontrado.{' '}
                <button type="button" onClick={() => { setMode('new'); setForm(p => ({ ...p, name: partySearch })) }}
                  className="text-[#7B5BF2] hover:text-[#9B7BFF]">
                  Crear como nuevo cliente
                </button>
              </p>
            )}
          </div>
        )}

        {/* Nuevo cliente */}
        {mode === 'new' && (
          <div className="space-y-3 bg-[#F4F7FC]/50 rounded-xl p-4">

            {/* Tipo y nombre */}
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Tipo" required>
                <select className={selectClass} value={form.partyType}
                  onChange={e => set('partyType', e.target.value)}>
                  {PARTY_TYPES.map(t => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </FormField>
              <FormField label="Nombre completo" required>
                <input className={inputClass} value={form.name}
                  onChange={e => set('name', e.target.value)}
                  placeholder="Carlos Mendoza" />
              </FormField>
            </div>

            {/* Empresa si es organización */}
            {form.partyType === 'ORGANIZATION' && (
              <FormField label="Empresa / Razón social">
                <input className={inputClass} value={form.company}
                  onChange={e => set('company', e.target.value)}
                  placeholder="Empresa SA" />
              </FormField>
            )}

            {/* Contacto */}
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Email">
                <input type="email" className={inputClass} value={form.email}
                  onChange={e => set('email', e.target.value)}
                  placeholder="carlos@email.com" />
              </FormField>
              <FormField label="Teléfono">
                <input className={inputClass} value={form.phone}
                  onChange={e => set('phone', e.target.value)}
                  placeholder="+54 11 1234 5678" />
              </FormField>
            </div>

            {/* Documento */}
            <div className="grid grid-cols-3 gap-3">
              <FormField label="Tipo doc.">
                <select className={selectClass} value={form.docType}
                  onChange={e => set('docType', e.target.value)}>
                  {DOC_TYPES.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </FormField>
              <FormField label="Nro. documento" hint=" ">
                <input className={inputClass} value={form.docNumber}
                  onChange={e => set('docNumber', e.target.value)}
                  placeholder="12.345.678" />
              </FormField>
              <FormField label="Ref. externa" hint="CRM, ticket, orden">
                <input className={inputClass} value={form.externalRef}
                  onChange={e => set('externalRef', e.target.value)}
                  placeholder="ORD-001" />
              </FormField>
            </div>

            {/* Dirección */}
            <FormField label="Dirección">
              <input className={inputClass} value={form.address}
                onChange={e => set('address', e.target.value)}
                placeholder="Av. Corrientes 1234, Piso 2" />
            </FormField>

            <div className="grid grid-cols-2 gap-3">
              <FormField label="Ciudad">
                <input className={inputClass} value={form.city}
                  onChange={e => set('city', e.target.value)}
                  placeholder="Buenos Aires" />
              </FormField>
              <FormField label="País">
                <select className={selectClass} value={form.country}
                  onChange={e => set('country', e.target.value)}>
                  {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </FormField>
            </div>

            {/* Notas del cliente */}
            <FormField label="Notas del cliente">
              <textarea className={`${inputClass} resize-none`} rows={2}
                value={form.notes}
                onChange={e => set('notes', e.target.value)}
                placeholder="Preferencias, alergias, observaciones..." />
            </FormField>
          </div>
        )}

        {/* Punto de venta y notas */}
        <div className="space-y-3 pt-2 border-t border-[#D8E2F0]">
          <FormField label="Punto de venta">
            <select className={selectClass} value={form.locationId}
              onChange={e => set('locationId', e.target.value)}>
              <option value="">Sin ubicación específica</option>
              {locations.map(l => (
                <option key={l.id} value={l.id}>{l.name} ({l.location_type})</option>
              ))}
            </select>
          </FormField>

          <FormField label="Notas de la venta" hint="Método de pago, condiciones, observaciones">
            <textarea className={`${inputClass} resize-none`} rows={2}
              value={form.saleNotes}
              onChange={e => set('saleNotes', e.target.value)}
              placeholder="Pagó en efectivo, retira en stand, descuento aplicado..." />
          </FormField>
        </div>

        <SubmitRow onCancel={onClose} loading={loading} label="Registrar venta" />
      </form>
    </Modal>
  )
}
