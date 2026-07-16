'use client'
import { useRef, useState } from 'react'
import { uploadImage } from '@/lib/api'

interface Props {
  value:    string
  onChange: (url: string) => void
  label?:   string
}

export function ImageUpload({ value, onChange, label = 'Imagen del producto' }: Props) {
  const fileRef             = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError]   = useState('')

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setError('')
    setUploading(true)
    try {
      const url = await uploadImage(file)
      onChange(url)
    } catch (err: any) {
      setError('Error al subir imagen. Intentá de nuevo.')
    }
    setUploading(false)
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div>
      <label className="block text-xs font-medium text-[#808085] mb-1.5">{label}</label>
      <div className="flex items-start gap-4">
        {/* Preview */}
        <div
          onClick={() => fileRef.current?.click()}
          className={`w-24 h-24 rounded-xl border-2 border-dashed flex items-center justify-center cursor-pointer transition-colors overflow-hidden flex-shrink-0 ${
            value ? 'border-[#D8E2F0]' : 'border-[#D8E2F0] hover:border-indigo-500'
          }`}>
          {value ? (
            <img src={value} alt="preview" className="w-full h-full object-cover" />
          ) : (
            <div className="text-center p-2">
              <div className="text-2xl mb-1">📷</div>
              <div className="text-xs text-[#A0A0A8]">Subir</div>
            </div>
          )}
        </div>

        <div className="flex-1 space-y-2">
          <button type="button" onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="w-full bg-[#F4F7FC] hover:bg-[#E2EAF4] disabled:opacity-50 text-[#4A4A50] text-xs font-medium py-2 rounded-lg transition-colors border border-[#D8E2F0]">
            {uploading ? '⟳ Subiendo...' : value ? '↑ Cambiar imagen' : '↑ Seleccionar archivo'}
          </button>

          {value && (
            <button type="button" onClick={() => onChange('')}
              className="w-full text-xs text-[#A0A0A8] hover:text-red-400 py-1 transition-colors">
              × Quitar imagen
            </button>
          )}

          <p className="text-xs text-[#A0A0A8]">JPG, PNG, WEBP · máx 5MB</p>
          {error && <p className="text-xs text-red-400">{error}</p>}
        </div>
      </div>

      <input ref={fileRef} type="file" accept=".jpg,.jpeg,.png,.webp,.gif"
        onChange={handleFile} className="hidden" />
    </div>
  )
}
