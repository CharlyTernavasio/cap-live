'use client'
import { useState, useEffect } from 'react'
import { Modal } from '@/components/ui/Modal'
import { FormField, inputClass, selectClass, SubmitRow } from '@/components/ui/FormField'
import { api } from '@/lib/api'

interface Props {
  open:      boolean
  onClose:   () => void
  onCreated: (campaign: any) => void
}

const CAMPAIGN_TYPES = [
  { value: 'CONCERT',          label: '🎵 Concierto / Recital',    color: 'text-pink-400' },
  { value: 'SPORT_EVENT',      label: '🏆 Evento deportivo',        color: 'text-emerald-400' },
  { value: 'RACE',             label: '🏃 Carrera / Competencia',   color: 'text-orange-400' },
  { value: 'RETAIL_DROP',      label: '👕 Lanzamiento retail',      color: 'text-blue-400' },
  { value: 'BRAND_ACTIVATION', label: '⚡ Activación de marca',     color: 'text-violet-400' },
  { value: 'LOYALTY_PROGRAM',  label: '⭐ Programa de fidelidad',   color: 'text-yellow-400' },
  { value: 'PRODUCT_LAUNCH',   label: '🚀 Lanzamiento de producto', color: 'text-cyan-400' },
]

export function CreateCampaignModal({ open, onClose, onCreated }: Props) {
  const [loading, setLoading]   = useState(false)
  const [locations, setLocations] = useState<any[]>([])
  const [form, setForm] = useState({
    campaignType: 'CONCERT',
    name:         '',
    description:  '',
    startDate:    '',
    endDate:      '',
    locationId:   '',
  })

  useEffect(() => {
    if (open) api.locations.list().then(setLocations)
  }, [open])

  function set(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const campaign = await api.campaigns.create({
        campaignType: form.campaignType,
        name:         form.name,
        description:  form.description  || undefined,
        startDate:    form.startDate    || undefined,
        endDate:      form.endDate      || undefined,
        locationId:   form.locationId   || undefined,
      })
      onCreated(campaign)
      onClose()
      setForm({ campaignType: 'CONCERT', name: '', description: '', startDate: '', endDate: '', locationId: '' })
    } catch (e: any) {
      toast.error('Error al crear campaña', e.message)
    }
    setLoading(false)
  }

  return (
    <Modal open={open} onClose={onClose} title="Crear campaña" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">

        {/* Tipo */}
        <FormField label="Tipo de campaña" required>
          <div className="grid grid-cols-2 gap-2">
            {CAMPAIGN_TYPES.map(t => (
              <button key={t.value} type="button"
                onClick={() => set('campaignType', t.value)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors text-left ${
                  form.campaignType === t.value
                    ? 'bg-[#7B5BF2] text-white'
                    : 'bg-[#F4F7FC] text-[#808085] hover:text-[#4A4A50]'
                }`}>
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </FormField>

        {/* Nombre */}
        <FormField label="Nombre" required>
          <input className={inputClass} value={form.name}
            onChange={e => set('name', e.target.value)}
            placeholder="OLGA Tour Merch 2026, Maratón BA 2026..." required />
        </FormField>

        {/* Descripción */}
        <FormField label="Descripción">
          <textarea className={`${inputClass} resize-none`} rows={2}
            value={form.description}
            onChange={e => set('description', e.target.value)}
            placeholder="Descripción de la campaña..." />
        </FormField>

        {/* Fechas */}
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Fecha de inicio">
            <input type="datetime-local" className={inputClass}
              value={form.startDate} onChange={e => set('startDate', e.target.value)} />
          </FormField>
          <FormField label="Fecha de fin">
            <input type="datetime-local" className={inputClass}
              value={form.endDate} onChange={e => set('endDate', e.target.value)} />
          </FormField>
        </div>

        {/* Location */}
        <FormField label="Ubicación principal">
          <select className={selectClass} value={form.locationId}
            onChange={e => set('locationId', e.target.value)}>
            <option value="">Sin ubicación</option>
            {locations.map(l => (
              <option key={l.id} value={l.id}>{l.name} ({l.location_type})</option>
            ))}
          </select>
        </FormField>

        <SubmitRow onCancel={onClose} loading={loading} label="Crear campaña" />
      </form>
    </Modal>
  )
}
