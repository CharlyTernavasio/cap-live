'use client'
import { useState, useEffect } from 'react'
import { Modal } from '@/components/ui/Modal'
import { FormField, selectClass, SubmitRow } from '@/components/ui/FormField'
import { api } from '@/lib/api'

interface Props {
  open:      boolean
  onClose:   () => void
  asset:     any
  onUpdated: (asset: any) => void
}

export function UpdateAssetModal({ open, onClose, asset, onUpdated }: Props) {
  const [loading, setLoading]       = useState(false)
  const [locations, setLocations]   = useState<any[]>([])
  const [status, setStatus]         = useState(asset?.status ?? 'IN_STOCK')
  const [locationId, setLocationId] = useState(asset?.current_location_id ?? '')

  useEffect(() => {
    if (open) {
      setStatus(asset?.status ?? 'IN_STOCK')
      setLocationId(asset?.current_location_id ?? '')
      api.locations.list().then(setLocations)
    }
  }, [open, asset])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const updated = await api.assets.update(asset.id, {
        status,
        currentLocationId: locationId || undefined,
      })
      onUpdated(updated)
      onClose()
    } catch (e: any) {
      toast.error('Error al actualizar', e.message)
    }
    setLoading(false)
  }

  return (
    <Modal open={open} onClose={onClose} title={`Actualizar — ${asset?.serial_number}`} size="sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Estado">
          <select className={selectClass} value={status} onChange={e => setStatus(e.target.value)}>
            {['CREATED','IN_STOCK','ASSIGNED','SOLD','ACTIVE','LOST','DAMAGED','RETIRED'].map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </FormField>

        <FormField label="Mover a ubicación">
          <select className={selectClass} value={locationId} onChange={e => setLocationId(e.target.value)}>
            <option value="">Mantener ubicación actual</option>
            {locations.map(l => (
              <option key={l.id} value={l.id}>{l.name} ({l.location_type})</option>
            ))}
          </select>
        </FormField>

        <SubmitRow onCancel={onClose} loading={loading} label="Actualizar" />
      </form>
    </Modal>
  )
}
