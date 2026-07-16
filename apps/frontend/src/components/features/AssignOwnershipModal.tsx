'use client'
import { useState, useEffect } from 'react'
import { Modal } from '@/components/ui/Modal'
import { FormField, inputClass, selectClass, SubmitRow } from '@/components/ui/FormField'
import { api } from '@/lib/api'

interface Props {
  open:      boolean
  onClose:   () => void
  assetId?:  string
  onAssigned: () => void
}

const OWNERSHIP_TYPES = [
  { value: 'OWNER',         label: 'Propietario' },
  { value: 'ASSIGNED_TO',   label: 'Asignado a' },
  { value: 'BORROWED_BY',   label: 'Prestado a' },
  { value: 'REGISTERED_TO', label: 'Registrado a' },
  { value: 'CLAIMED_BY',    label: 'Reclamado por' },
]

const PARTY_TYPES = [
  { value: 'CUSTOMER',     label: 'Cliente' },
  { value: 'FAN',          label: 'Fan' },
  { value: 'ATHLETE',      label: 'Atleta' },
  { value: 'STAFF',        label: 'Staff' },
  { value: 'ORGANIZATION', label: 'Organización' },
  { value: 'SPONSOR',      label: 'Sponsor' },
  { value: 'OPERATOR',     label: 'Operador' },
]

export function AssignOwnershipModal({ open, onClose, assetId, onAssigned }: Props) {
  const [loading, setLoading]   = useState(false)
  const [parties, setParties]   = useState<any[]>([])
  const [assets, setAssets]     = useState<any[]>([])
  const [mode, setMode]         = useState<'existing' | 'new'>('existing')
  const [form, setForm] = useState({
    assetId:       assetId ?? '',
    partyId:       '',
    ownershipType: 'OWNER',
    // new party fields
    partyType:  'FAN',
    name:       '',
    email:      '',
    phone:      '',
    externalRef:'',
  })

  useEffect(() => {
    if (!open) return
    Promise.all([
      api.parties.list(),
      assetId ? Promise.resolve([]) : api.assets.list(),
    ]).then(([p, a]) => { setParties(p); if (!assetId) setAssets(a) })
  }, [open])

  function set(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      let partyId = form.partyId

      // Create new party if needed
      if (mode === 'new') {
        const party = await api.parties.create({
          partyType:         form.partyType,
          name:              form.name,
          email:             form.email      || undefined,
          phone:             form.phone      || undefined,
          externalReference: form.externalRef || undefined,
        })
        partyId = party.id
      }

      await api.ownership.assign({
        assetId:       form.assetId || assetId,
        partyId,
        ownershipType: form.ownershipType,
      })

      onAssigned()
      onClose()
    } catch (e: any) {
      toast.error('Error al asignar', e.message)
    }
    setLoading(false)
  }

  return (
    <Modal open={open} onClose={onClose} title="Asignar propietario" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">

        {/* Asset selector si no viene preseleccionado */}
        {!assetId && (
          <FormField label="Asset" required>
            <select className={selectClass} value={form.assetId}
              onChange={e => set('assetId', e.target.value)} required>
              <option value="">Seleccioná un asset</option>
              {assets.map(a => (
                <option key={a.id} value={a.id}>
                  {a.serial_number} — {a.product_name}
                </option>
              ))}
            </select>
          </FormField>
        )}

        {/* Tipo de ownership */}
        <FormField label="Tipo de asignación" required>
          <div className="grid grid-cols-3 gap-2">
            {OWNERSHIP_TYPES.map(t => (
              <button key={t.value} type="button"
                onClick={() => set('ownershipType', t.value)}
                className={`py-2 rounded-lg text-xs font-medium transition-colors ${
                  form.ownershipType === t.value
                    ? 'bg-[#7B5BF2] text-white'
                    : 'bg-[#F4F7FC] text-[#808085] hover:text-[#4A4A50]'
                }`}>{t.label}</button>
            ))}
          </div>
        </FormField>

        {/* Persona — existente o nueva */}
        <div>
          <div className="flex gap-2 mb-3">
            <button type="button" onClick={() => setMode('existing')}
              className={`flex-1 py-2 rounded-lg text-xs font-medium transition-colors ${
                mode === 'existing' ? 'bg-[#7B5BF2] text-white' : 'bg-[#F4F7FC] text-[#808085]'
              }`}>Persona existente</button>
            <button type="button" onClick={() => setMode('new')}
              className={`flex-1 py-2 rounded-lg text-xs font-medium transition-colors ${
                mode === 'new' ? 'bg-[#7B5BF2] text-white' : 'bg-[#F4F7FC] text-[#808085]'
              }`}>Nueva persona</button>
          </div>

          {mode === 'existing' ? (
            <FormField label="Seleccioná persona" required>
              <select className={selectClass} value={form.partyId}
                onChange={e => set('partyId', e.target.value)} required>
                <option value="">Seleccioná...</option>
                {parties.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {p.party_type} {p.email ? `(${p.email})` : ''}
                  </option>
                ))}
              </select>
            </FormField>
          ) : (
            <div className="space-y-3 bg-[#F4F7FC]/50 rounded-xl p-4">
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Tipo" required>
                  <select className={selectClass} value={form.partyType}
                    onChange={e => set('partyType', e.target.value)}>
                    {PARTY_TYPES.map(t => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </FormField>
                <FormField label="Nombre" required>
                  <input className={inputClass} value={form.name}
                    onChange={e => set('name', e.target.value)}
                    placeholder="Carlos Mendoza" required={mode === 'new'} />
                </FormField>
              </div>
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
              <FormField label="Referencia externa" hint="ID en sistema externo (CRM, ticket, etc.)">
                <input className={inputClass} value={form.externalRef}
                  onChange={e => set('externalRef', e.target.value)}
                  placeholder="TKT-001, FAN-2026..." />
              </FormField>
            </div>
          )}
        </div>

        <SubmitRow onCancel={onClose} loading={loading} label="Asignar" />
      </form>
    </Modal>
  )
}
