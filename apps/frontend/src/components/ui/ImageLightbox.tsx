'use client'
import { useEffect } from 'react'
import { createPortal } from 'react-dom'

interface Props {
  images:  string[]
  current: number
  onClose: () => void
  onPrev:  () => void
  onNext:  () => void
}

export function ImageLightbox({ images, current, onClose, onPrev, onNext }: Props) {
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft')  onPrev()
      if (e.key === 'ArrowRight') onNext()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose, onPrev, onNext])

  const el = typeof document !== 'undefined' ? document.body : null
  if (!el) return null

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90"
      onClick={onClose}>

      {/* Close */}
      <button onClick={onClose}
        className="absolute top-4 right-4 text-white/60 hover:text-white text-2xl w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors">
        ×
      </button>

      {/* Counter */}
      {images.length > 1 && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 text-white/50 text-sm">
          {current + 1} / {images.length}
        </div>
      )}

      {/* Prev */}
      {images.length > 1 && (
        <button onClick={e => { e.stopPropagation(); onPrev() }}
          className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-white/60 hover:text-white text-2xl rounded-full hover:bg-white/10 transition-colors">
          ‹
        </button>
      )}

      {/* Image */}
      <img
        src={images[current]}
        alt={`Imagen ${current + 1}`}
        className="max-w-[90vw] max-h-[85vh] object-contain rounded-lg shadow-2xl"
        onClick={e => e.stopPropagation()}
      />

      {/* Next */}
      {images.length > 1 && (
        <button onClick={e => { e.stopPropagation(); onNext() }}
          className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-white/60 hover:text-white text-2xl rounded-full hover:bg-white/10 transition-colors">
          ›
        </button>
      )}

      {/* Thumbnails */}
      {images.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
          {images.map((img, i) => (
            <button key={i} onClick={e => { e.stopPropagation(); }}
              className={`w-12 h-8 rounded overflow-hidden border-2 transition-colors ${
                i === current ? 'border-indigo-400' : 'border-white/20 hover:border-white/40'
              }`}>
              <img src={img} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>,
    el
  )
}
