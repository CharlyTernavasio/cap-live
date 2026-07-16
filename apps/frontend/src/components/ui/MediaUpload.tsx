'use client'
import { useState, useRef } from 'react'
import { uploadImage } from '@/lib/api'
import { ImageLightbox } from './ImageLightbox'

interface Props {
  images:           string[]
  videos:           string[]
  onChange?:        (images: string[], videos: string[]) => void
  onImagesChange?:  (images: string[]) => void
  onVideosChange?:  (videos: string[]) => void
}

export function MediaUpload({ images, videos, onChange, onImagesChange, onVideosChange }: Props) {
  const [uploading, setUploading]       = useState(false)
  const [videoInput, setVideoInput]     = useState('')
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [lightboxIdx, setLightboxIdx]   = useState(0)
  const [dragIdx, setDragIdx]           = useState<number | null>(null)
  const [dragOverIdx, setDragOverIdx]   = useState<number | null>(null)
  const dragItem  = useRef<number | null>(null)
  const dragOverItem = useRef<number | null>(null)

  function handleChange(newImages: string[], newVideos: string[]) {
    if (onChange)        onChange(newImages, newVideos)
    if (onImagesChange)  onImagesChange(newImages)
    if (onVideosChange)  onVideosChange(newVideos)
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    if (!files.length) return
    setUploading(true)
    try {
      const urls = await Promise.all(files.map(f => uploadImage(f)))
      handleChange([...images, ...urls], videos)
    } catch (err: any) {
      alert('Error al subir imagen: ' + err.message)
    }
    setUploading(false)
    e.target.value = ''
  }

  function removeImage(i: number) {
    handleChange(images.filter((_, idx) => idx !== i), videos)
  }

  function removeVideo(i: number) {
    handleChange(images, videos.filter((_, idx) => idx !== i))
  }

  function addVideo() {
    const url = videoInput.trim()
    if (!url) return
    let embedUrl = url
    const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&?/]+)/)
    if (ytMatch) embedUrl = `https://www.youtube.com/embed/${ytMatch[1]}`
    handleChange(images, [...videos, embedUrl])
    setVideoInput('')
  }

  function openLightbox(i: number) {
    setLightboxIdx(i)
    setLightboxOpen(true)
  }

  // Drag & drop handlers
  function handleDragStart(i: number) {
    dragItem.current = i
    setDragIdx(i)
  }

  function handleDragEnter(i: number) {
    dragOverItem.current = i
    setDragOverIdx(i)
  }

  function handleDragEnd() {
    if (dragItem.current === null || dragOverItem.current === null) {
      setDragIdx(null)
      setDragOverIdx(null)
      return
    }
    const newImages = [...images]
    const draggedItem = newImages.splice(dragItem.current, 1)[0]
    newImages.splice(dragOverItem.current, 0, draggedItem)
    handleChange(newImages, videos)
    dragItem.current     = null
    dragOverItem.current = null
    setDragIdx(null)
    setDragOverIdx(null)
  }

  return (
    <div className="space-y-4">

      {/* Images */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <div>
            <label className="text-xs font-medium text-[#808085]">Imágenes</label>
            {images.length > 1 && (
              <span className="text-xs text-[#A0A0A8] ml-2">— arrastrá para reordenar</span>
            )}
          </div>
          <label className={`text-xs text-[#7B5BF2] hover:text-[#6A4AE0] cursor-pointer transition-colors ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
            {uploading ? 'Subiendo...' : '+ Agregar imagen'}
            <input type="file" accept="image/*" multiple className="hidden"
              onChange={handleFileChange} disabled={uploading} />
          </label>
        </div>

        {images.length > 0 ? (
          <div className="grid grid-cols-4 gap-2">
            {images.map((img, i) => (
              <div
                key={img + i}
                draggable
                onDragStart={() => handleDragStart(i)}
                onDragEnter={() => handleDragEnter(i)}
                onDragEnd={handleDragEnd}
                onDragOver={e => e.preventDefault()}
                className={`relative group aspect-square rounded-lg overflow-hidden border-2 transition-all cursor-grab active:cursor-grabbing ${
                  dragOverIdx === i && dragIdx !== i
                    ? 'border-[#7B5BF2] scale-95'
                    : dragIdx === i
                    ? 'border-[#7B5BF2] opacity-50'
                    : 'border-transparent'
                }`}
                style={{ backgroundColor: '#F4F7FC' }}>

                <img
                  src={img}
                  alt={`Imagen ${i + 1}`}
                  className="w-full h-full object-contain p-1 transition-transform duration-200 group-hover:scale-105"
                  onClick={() => openLightbox(i)}
                  onError={e => (e.currentTarget.style.display = 'none')}
                  style={{ cursor: 'zoom-in' }}
                />

                {/* Overlay */}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors pointer-events-none" />

                {/* Zoom icon */}
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20">
                  <span className="text-white text-lg drop-shadow">🔍</span>
                </div>

                {/* Delete button */}
                <button
                  onClick={e => { e.stopPropagation(); removeImage(i) }}
                  className="absolute top-1 right-1 w-5 h-5 bg-red-500 hover:bg-red-400 text-white rounded-full text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10">
                  ×
                </button>

                {/* Primary badge */}
                {i === 0 && (
                  <div className="absolute bottom-1 left-1 text-white text-xs px-1.5 py-0.5 rounded pointer-events-none"
                    style={{ backgroundColor: '#7B5BF2' }}>
                    principal
                  </div>
                )}

                {/* Drag handle hint */}
                <div className="absolute top-1 left-1 opacity-0 group-hover:opacity-60 transition-opacity pointer-events-none">
                  <span className="text-white text-xs">⠿</span>
                </div>
              </div>
            ))}

            {/* Upload more */}
            <label className="aspect-square rounded-lg border-2 border-dashed border-[#D8E2F0] flex flex-col items-center justify-center cursor-pointer hover:border-[#7B5BF2] hover:bg-[#F4F7FC] transition-colors">
              <span className="text-2xl text-[#D8E2F0]">+</span>
              <span className="text-xs text-[#A0A0A8] mt-1">Agregar</span>
              <input type="file" accept="image/*" multiple className="hidden"
                onChange={handleFileChange} disabled={uploading} />
            </label>
          </div>
        ) : (
          <div className="border-2 border-dashed border-[#D8E2F0] rounded-xl p-6 text-center hover:border-[#7B5BF2] transition-colors">
            <div className="text-[#A0A0A8] text-sm mb-1">Sin imágenes</div>
            <label className="text-xs text-[#7B5BF2] hover:text-[#6A4AE0] cursor-pointer transition-colors">
              Subir imagen
              <input type="file" accept="image/*" multiple className="hidden"
                onChange={handleFileChange} />
            </label>
          </div>
        )}
      </div>

      {/* Videos */}
      <div>
        <label className="text-xs font-medium text-[#808085] block mb-2">Videos (YouTube)</label>
        {videos.length > 0 && (
          <div className="grid grid-cols-2 gap-2 mb-2">
            {videos.map((v, i) => (
              <div key={i} className="relative group rounded-lg overflow-hidden bg-[#F4F7FC]">
                <iframe src={v} className="w-full h-24" allowFullScreen />
                <button onClick={() => removeVideo(i)}
                  className="absolute top-1 right-1 w-5 h-5 bg-red-500 hover:bg-red-400 text-white rounded-full text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <input
            className="flex-1 bg-[#F4F7FC] border border-[#D8E2F0] rounded-lg px-3 py-1.5 text-xs text-[#2F2E2E] placeholder-[#A0A0A8] focus:outline-none focus:ring-2 focus:ring-violet-300"
            placeholder="https://youtube.com/watch?v=..."
            value={videoInput}
            onChange={e => setVideoInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addVideo()}
          />
          <button onClick={addVideo} type="button"
            className="text-xs text-[#7B5BF2] hover:text-[#6A4AE0] px-3 py-1.5 rounded-lg border border-[#D8E2F0] hover:border-[#7B5BF2] transition-colors">
            + Agregar
          </button>
        </div>
      </div>

      {/* Lightbox */}
      {lightboxOpen && images.length > 0 && (
        <ImageLightbox
          images={images}
          current={lightboxIdx}
          onClose={() => setLightboxOpen(false)}
          onPrev={() => setLightboxIdx(i => (i - 1 + images.length) % images.length)}
          onNext={() => setLightboxIdx(i => (i + 1) % images.length)}
        />
      )}
    </div>
  )
}
