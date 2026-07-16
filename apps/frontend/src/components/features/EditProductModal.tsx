'use client'
import { useState, useEffect } from 'react'
import { Modal } from '@/components/ui/Modal'
import { FormField, inputClass, selectClass, SubmitRow } from '@/components/ui/FormField'
import { CollapsibleSection } from '@/components/ui/CollapsibleSection'
import { MediaUpload } from '@/components/ui/MediaUpload'
import { DynamicAttributes } from '@/components/ui/DynamicAttributes'
import { api } from '@/lib/api'
import { useToast } from '@/components/ui/Toast'
import { COUNTRIES } from '@/lib/countries'

interface Props {
  open:      boolean
  onClose:   () => void
  product:   any
  onUpdated: (product: any) => void
}

type Section = 'identification' | 'stock' | 'attributes' | 'media'

const UNITS = ['unidad','par','kit','caja','rollo','metro','kg','litro']

export function EditProductModal({ open, onClose, product, onUpdated }: Props) {
  const toast = useToast()
  const [loading, setLoading]         = useState(false)
  const [verticals, setVerticals]     = useState<any[]>([])
  const [categories, setCategories]   = useState<any[]>([])
  const [suppliers, setSuppliers]     = useState<any[]>([])
  const [openSection, setOpenSection] = useState<Section>('identification')
  const [images, setImages]           = useState<string[]>([])
  const [videos, setVideos]           = useState<string[]>([])
  const [extraAttrs, setExtraAttrs]   = useState<Record<string,string>>({})
  const [customFields, setCustomFields] = useState<{key:string;value:string}[]>([])
  const [vertical, setVertical]       = useState('')

  const [form, setForm] = useState({
    name: '', description: '', category: '',
    brand: '', supplierId: '', barcode: '',
    costPrice: '', salePrice: '', minStock: '0',
    unit: 'unidad', countryOfOrigin: '', internalNotes: '',
  })

  useEffect(() => {
    if (!open || !product) return

    Promise.all([
      api.settings.verticals(),
      api.settings.suppliers(),
    ]).then(([v, s]) => {
      setVerticals(v)
      setSuppliers(s)
    })

    const attrs = product.attributes_json ?? {}
    const v = product.vertical ?? ''
    setVertical(v)

    setForm({
      name:            product.name            ?? '',
      description:     product.description     ?? '',
      category:        product.category        ?? '',
      brand:           product.brand           ?? '',
      supplierId:      product.supplier_id     ?? '',
      barcode:         product.barcode         ?? '',
      costPrice:       product.cost_price      ? String(product.cost_price)  : '',
      salePrice:       product.sale_price      ? String(product.sale_price)  : '',
      minStock:        product.min_stock       ? String(product.min_stock)   : '0',
      unit:            product.unit            ?? 'unidad',
      countryOfOrigin: product.country_of_origin ?? '',
      internalNotes:   product.internal_notes  ?? '',
    })

    // Load images
    const loadedImages: string[] = Array.isArray(attrs.images)
      ? attrs.images : attrs.imageUrl ? [attrs.imageUrl] : []
    setImages(loadedImages)
    setVideos(Array.isArray(attrs.videos) ? attrs.videos : [])

    // Split attrs into schema fields and custom fields
    const skipKeys = ['images','imageUrl','videos']
    const remaining: Record<string,string> = {}
    const custom: {key:string;value:string}[] = []
    Object.entries(attrs).forEach(([k, val]) => {
      if (!skipKeys.includes(k)) remaining[k] = String(val)
    })
    setExtraAttrs(remaining)
    setCustomFields(custom)
  }, [open, product])

  useEffect(() => {
    if (!vertical) return
    api.settings.categories(vertical).then(setCategories)
  }, [vertical])

  const selectedCategory = categories.find(c => c.name === form.category)
  const attrSchema = selectedCategory?.attributes_schema ?? []

  // Schema keys — to separate from custom fields
  const schemaKeys = new Set(attrSchema.map((f: any) => f.key))
  const schemaValues: Record<string,string> = {}
  const customFromAttrs: {key:string;value:string}[] = []

  Object.entries(extraAttrs).forEach(([k, v]) => {
    if (schemaKeys.has(k)) schemaValues[k] = v
    else customFromAttrs.push({ key: k, value: v })
  })

  function set(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  function addCustomField() {
    setCustomFields(prev => [...prev, { key: '', value: '' }])
  }

  function setCustomField(i: number, field: 'key' | 'value', value: string) {
    setCustomFields(prev => prev.map((f, idx) => idx === i ? { ...f, [field]: value } : f))
  }

  function removeCustomField(i: number) {
    setCustomFields(prev => prev.filter((_, idx) => idx !== i))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const attrs: Record<string,any> = { ...schemaValues, ...extraAttrs }
      customFields.filter(f => f.key.trim()).forEach(f => { attrs[f.key] = f.value })
      customFromAttrs.forEach(f => { if (f.key && !attrs[f.key]) attrs[f.key] = f.value })
      if (images.length) { attrs.images = images; attrs.imageUrl = images[0] }
      if (videos.length)   attrs.videos = videos

      const updated = await api.products.update(product.id, {
        name:            form.name,
        description:     form.description     || undefined,
        category:        form.category        || undefined,
        vertical,
        brand:           form.brand           || undefined,
        supplierId:      form.supplierId       || undefined,
        barcode:         form.barcode         || undefined,
        costPrice:       form.costPrice       ? parseFloat(form.costPrice)  : undefined,
        salePrice:       form.salePrice       ? parseFloat(form.salePrice)  : undefined,
        minStock:        form.minStock        ? parseInt(form.minStock)     : 0,
        unit:            form.unit            || undefined,
        countryOfOrigin: form.countryOfOrigin || undefined,
        internalNotes:   form.internalNotes   || undefined,
        attributesJson:  Object.keys(attrs).length > 0 ? attrs : undefined,
      })
      onUpdated(updated)
      onClose()
    } catch (e: any) {
      toast.error('Error al actualizar producto', e.message)
    }
    setLoading(false)
  }

  return (
    <Modal open={open} onClose={onClose} title={`Editar — ${product?.name}`} size="lg">
      <form onSubmit={handleSubmit} className="space-y-3">

        {/* Vertical */}
        <div>
          <label className="block text-xs font-medium text-[#808085] mb-2">Vertical</label>
          <div className="flex flex-wrap gap-2">
            {verticals.map(v => (
              <button key={v.slug} type="button" onClick={() => setVertical(v.slug)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors"
                style={{
                  backgroundColor: vertical === v.slug ? '#7B5BF2' : '#F4F7FC',
                  borderColor:     vertical === v.slug ? '#7B5BF2' : '#D8E2F0',
                  color:           vertical === v.slug ? '#FFFFFF'  : '#4A4A50',
                }}>
                <span>{v.icon}</span>{v.name}
              </button>
            ))}
          </div>
        </div>

        {/* Identificación */}
        <CollapsibleSection
          title="Identificación"
          summary={[form.name, form.category, form.brand].filter(Boolean).join(' · ') || 'Nombre, categoría, marca, proveedor'}
          open={openSection === 'identification'}
          onToggle={() => setOpenSection(openSection === 'identification' ? 'stock' : 'identification')}>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Nombre" required>
              <input className={inputClass} value={form.name}
                onChange={e => set('name', e.target.value)} />
            </FormField>
            <FormField label="Categoría">
              <select className={selectClass} value={form.category}
                onChange={e => { set('category', e.target.value) }}>
                <option value="">Sin categoría</option>
                {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>
            </FormField>
            <FormField label="Marca">
              <input className={inputClass} value={form.brand}
                onChange={e => set('brand', e.target.value)} />
            </FormField>
            <FormField label="Proveedor">
              <select className={selectClass} value={form.supplierId}
                onChange={e => set('supplierId', e.target.value)}>
                <option value="">Sin proveedor</option>
                {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </FormField>
            <FormField label="Código de barras">
              <input className={inputClass} value={form.barcode}
                onChange={e => set('barcode', e.target.value)} />
            </FormField>
          </div>
          <div className="mt-3">
            <FormField label="Descripción">
              <textarea className={`${inputClass} resize-none`} rows={2}
                value={form.description} onChange={e => set('description', e.target.value)} />
            </FormField>
          </div>
        </CollapsibleSection>

        {/* Stock y precios */}
        <CollapsibleSection
          title="Stock y precios"
          summary={[form.salePrice ? `Venta: $${form.salePrice}` : '', form.costPrice ? `Costo: $${form.costPrice}` : '', form.minStock ? `Mín: ${form.minStock}` : ''].filter(Boolean).join(' · ') || 'Precios, stock mínimo, unidad, origen'}
          open={openSection === 'stock'}
          onToggle={() => setOpenSection(openSection === 'stock' ? 'identification' : 'stock')}>
          <div className="grid grid-cols-3 gap-3">
            <FormField label="Precio costo $">
              <input type="number" className={inputClass} value={form.costPrice}
                onChange={e => set('costPrice', e.target.value)} />
            </FormField>
            <FormField label="Precio venta $">
              <input type="number" className={inputClass} value={form.salePrice}
                onChange={e => set('salePrice', e.target.value)} />
            </FormField>
            <FormField label="Stock mínimo">
              <input type="number" className={inputClass} value={form.minStock}
                onChange={e => set('minStock', e.target.value)} />
            </FormField>
            <FormField label="Unidad">
              <select className={selectClass} value={form.unit} onChange={e => set('unit', e.target.value)}>
                {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </FormField>
            <FormField label="País de origen">
              <select className={selectClass} value={form.countryOfOrigin}
                onChange={e => set('countryOfOrigin', e.target.value)}>
                <option value="">Seleccioná...</option>
                {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </FormField>
          </div>
          <div className="mt-3">
            <FormField label="Notas internas">
              <textarea className={`${inputClass} resize-none`} rows={2}
                value={form.internalNotes} onChange={e => set('internalNotes', e.target.value)} />
            </FormField>
          </div>
        </CollapsibleSection>

        {/* Atributos dinámicos */}
        <CollapsibleSection
          title={`Atributos${form.category ? ` — ${form.category}` : ''}`}
          summary={attrSchema.length > 0 ? `${attrSchema.length} campos predefinidos` : 'Campos personalizados del producto'}
          open={openSection === 'attributes'}
          onToggle={() => setOpenSection(openSection === 'attributes' ? 'identification' : 'attributes')}>

          {attrSchema.length > 0 ? (
            <div className="space-y-4">
              <DynamicAttributes
                schema={attrSchema}
                values={{ ...schemaValues, ...extraAttrs }}
                onChange={vals => setExtraAttrs(vals)} />
              <div className="border-t border-[#E2EAF4] pt-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-[#A0A0A8]">Campos adicionales</span>
                  <button type="button" onClick={addCustomField}
                    className="text-xs text-[#7B5BF2] hover:text-[#6A4AE0]">+ Agregar campo</button>
                </div>
                {customFields.map((f, i) => (
                  <div key={i} className="flex gap-2 mb-2">
                    <input className={`${inputClass} flex-1`} placeholder="nombre del campo"
                      value={f.key} onChange={e => setCustomField(i, 'key', e.target.value)} />
                    <input className={`${inputClass} flex-1`} placeholder="valor"
                      value={f.value} onChange={e => setCustomField(i, 'value', e.target.value)} />
                    <button type="button" onClick={() => removeCustomField(i)}
                      className="text-[#A0A0A8] hover:text-red-500 px-2">×</button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-[#A0A0A8]">
                {form.category ? 'Sin atributos predefinidos.' : 'Seleccioná una categoría.'}
                {' '}Podés agregar campos custom:
              </p>
              <div className="flex justify-end">
                <button type="button" onClick={addCustomField}
                  className="text-xs text-[#7B5BF2] hover:text-[#6A4AE0]">+ Agregar campo</button>
              </div>
              {[...customFromAttrs, ...customFields].map((f, i) => (
                <div key={i} className="flex gap-2">
                  <input className={`${inputClass} flex-1`} placeholder="nombre del campo"
                    value={f.key} onChange={e => setCustomField(i, 'key', e.target.value)} />
                  <input className={`${inputClass} flex-1`} placeholder="valor"
                    value={f.value} onChange={e => setCustomField(i, 'value', e.target.value)} />
                  <button type="button" onClick={() => removeCustomField(i)}
                    className="text-[#A0A0A8] hover:text-red-500 px-2">×</button>
                </div>
              ))}
            </div>
          )}
        </CollapsibleSection>

        {/* Media */}
        <CollapsibleSection
          title="Imágenes y videos"
          summary={images.length > 0 ? `${images.length} imagen${images.length > 1 ? 'es' : ''}${videos.length > 0 ? `, ${videos.length} video${videos.length > 1 ? 's' : ''}` : ''}` : 'Fotos y videos del producto'}
          open={openSection === 'media'}
          onToggle={() => setOpenSection(openSection === 'media' ? 'identification' : 'media')}>
          <MediaUpload
            images={images} videos={videos}
            onChange={(imgs, vids) => { setImages(imgs); setVideos(vids) }} />
        </CollapsibleSection>

        <SubmitRow onCancel={onClose} loading={loading} label="Guardar cambios" />
      </form>
    </Modal>
  )
}
