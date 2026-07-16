'use client'
import { useState, useEffect } from 'react'
import { Modal } from '@/components/ui/Modal'
import { FormField, inputClass, selectClass, SubmitRow } from '@/components/ui/FormField'
import { api } from '@/lib/api'

interface Props {
  open:      boolean
  onClose:   () => void
  onCreated: (location: any) => void
}

const LOCATION_TYPES = [
  'WAREHOUSE', 'BOX', 'STORE', 'EVENT_VENUE',
  'STAND', 'CHECKPOINT', 'SPORT_ZONE', 'CUSTOMER'
]

export function CreateLocationModal({ open, onClose, onCreated }: Props) {
  const [loading, setLoading]   = useState(false)
  const [locations, setLocations] = useState<any[]>([])
  const [form, setForm] = useState({
    locationType: 'WAREHOUSE', name: '', description: '', parentLocationId: '',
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
      const location = await api.locations.create({
        locationType:      form.locationType,
        name:              form.name,
        description:       form.description    || undefined,
        parentLocationId:  form.parentLocationId || undefined,
      })
      onCreated(location)
      onClose()
      setForm({ locationType: 'WAREHOUSE', name: '', description: '', parentLocationId: '' })
    } catch (e: any) {
      toast.error('Error al crear ubicación', e.message)
    }
    setLoading(false)
  }

  return (
    <Modal open={open} onClose={onClose} title="Crear ubicación" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Tipo" required>
            <select className={selectClass} value={form.locationType}
              onChange={e => set('locationType', e.target.value)}>
              {LOCATION_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </FormField>
          <FormField label="Ubicación padre">
            <select className={selectClass} value={form.parentLocationId}
              onChange={e => set('parentLocationId', e.target.value)}>
              <option value="">Sin padre</option>
              {locations.map(l => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </FormField>
        </div>

        <FormField label="Nombre" required>
          <input className={inputClass} value={form.name}
            onChange={e => set('name', e.target.value)}
            placeholder="Depósito Central, Caja #1..." required />
        </FormField>

        <FormField label="Descripción">
          <input className={inputClass} value={form.description}
            onChange={e => set('description', e.target.value)}
            placeholder="Descripción opcional" />
        </FormField>

        <SubmitRow onCancel={onClose} loading={loading} label="Crear ubicación" />
      </form>
    </Modal>
  )
}
