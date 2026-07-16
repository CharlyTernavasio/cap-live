'use client'
import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { api } from '@/lib/api'
import Link from 'next/link'
import { CreateProductModal } from '@/components/features/CreateProductModal'
import { EditProductModal } from '@/components/features/EditProductModal'
import { BulkCreateAssetsModal } from '@/components/features/BulkCreateAssetsModal'
import { useAuth } from '@/hooks/useAuth'
import { canAccess } from '@/lib/auth'
import { useToast } from '@/components/ui/Toast'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { ImageLightbox } from '@/components/ui/ImageLightbox'

const verticalColor: Record<string, string> = {
  retail:      'text-blue-400 bg-blue-500/10',
  sports:      'text-emerald-400 bg-emerald-500/10',
  events:      'text-pink-400 bg-pink-500/10',
  pharma:      'text-cyan-400 bg-cyan-500/10',
  luxury:      'text-yellow-400 bg-yellow-500/10',
  logistics:   'text-orange-400 bg-orange-500/10',
  credentials: 'text-violet-400 bg-violet-500/10',
  collectibles:'text-rose-400 bg-rose-500/10',
}

function ProductCard({ product, canWrite, onEdit, onDelete, onBulk }: {
  product:  any
  canWrite: boolean
  onEdit:   () => void
  onDelete: () => void
  onBulk:   () => void
}) {
  const attrs   = product.attributes_json ?? {}
  const images: string[] = Array.isArray(attrs.images)
    ? attrs.images : attrs.imageUrl ? [attrs.imageUrl] : []

  const [imgIdx, setImgIdx]         = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [lightboxIdx, setLightboxIdx]   = useState(0)

  function openLightbox(i: number) {
    setLightboxIdx(i)
    setLightboxOpen(true)
  }

  const displayAttrs = Object.entries(attrs).filter(
    ([k]) => !['images','imageUrl','videos'].includes(k)
  )

  return (
    <>
      <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden hover:border-[#D8E2F0] transition-colors group">

        {/* Image */}
        {images.length > 0 ? (
          <div className="relative w-full h-56 bg-[#F4F7FC]">
            <img
              src={images[imgIdx]}
              alt={product.name}
              className="w-full h-full object-contain cursor-zoom-in transition-transform duration-200 group-hover:scale-[1.02] p-2"
              onClick={() => openLightbox(imgIdx)}
              onError={e => (e.currentTarget.style.display = 'none')}
            />

            {/* Zoom hint */}
            <div className="absolute top-2 right-2 bg-black/50 text-white/70 text-xs px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
              🔍
            </div>

            {/* Nav arrows */}
            {images.length > 1 && (
              <>
                <button onClick={e => { e.stopPropagation(); setImgIdx(i => (i - 1 + images.length) % images.length) }}
                  className="absolute left-1 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/50 text-white text-sm flex items-center justify-center hover:bg-black/70 transition-colors">
                  ‹
                </button>
                <button onClick={e => { e.stopPropagation(); setImgIdx(i => (i + 1) % images.length) }}
                  className="absolute right-1 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/50 text-white text-sm flex items-center justify-center hover:bg-black/70 transition-colors">
                  ›
                </button>
                {/* Dots */}
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                  {images.map((_, i) => (
                    <button key={i} onClick={() => setImgIdx(i)}
                      className={`w-1.5 h-1.5 rounded-full transition-colors ${i === imgIdx ? 'bg-white' : 'bg-white/40'}`} />
                  ))}
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="w-full h-40 bg-[#F4F7FC] flex items-center justify-center">
            <span className="text-4xl opacity-10">◈</span>
          </div>
        )}

        <div className="p-5">
          <div className="flex items-start justify-between mb-3">
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${verticalColor[product.vertical] ?? 'text-[#808085] bg-[#F4F7FC]'}`}>
              {product.vertical ?? 'general'}
            </span>
            <div className="flex items-center gap-2">
              {(product.stock_count ?? 0) <= (product.min_stock ?? 0) && product.min_stock > 0 && (
                <span className="text-xs text-red-400 bg-red-500/10 px-1.5 py-0.5 rounded">⚠ stock bajo</span>
              )}
              <span className="text-xs text-[#A0A0A8]">{product.stock_count ?? 0} en stock</span>
            </div>
          </div>

          <div className="text-sm font-medium text-[#2F2E2E] mb-1">{product.name}</div>
          <div className="text-xs text-[#A0A0A8] font-mono mb-2">{product.sku}</div>
          {product.category && <div className="text-xs text-[#A0A0A8] mb-2">{product.category}</div>}

          {(product.sale_price || product.cost_price) && (
            <div className="flex gap-3 mb-2">
              {product.sale_price && (
                <span className="text-xs text-emerald-400">$ {Number(product.sale_price).toLocaleString('es-AR')}</span>
              )}
              {product.cost_price && (
                <span className="text-xs text-[#A0A0A8]">Costo: $ {Number(product.cost_price).toLocaleString('es-AR')}</span>
              )}
            </div>
          )}

          {displayAttrs.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-3">
              {displayAttrs.slice(0, 3).map(([k, v]) => (
                <span key={k} className="text-xs bg-[#F4F7FC] text-[#808085] px-2 py-0.5 rounded">
                  {k}: {String(v)}
                </span>
              ))}
            </div>
          )}

          {canWrite && (
            <div className="flex flex-wrap gap-2 pt-3 border-t border-[#D8E2F0] opacity-0 group-hover:opacity-100 transition-opacity">
              <Link href={`/products/${product.id}`}
                className="flex-1 text-center text-xs text-[#808085] hover:text-[#4A4A50] py-1.5 rounded-lg hover:bg-[#F4F7FC] transition-colors">
                Ver stock
              </Link>
              <button onClick={onBulk}
                className="flex-1 text-xs text-emerald-400 hover:text-emerald-300 py-1.5 rounded-lg hover:bg-emerald-500/10 transition-colors">
                + Lote
              </button>
              <button onClick={onEdit}
                className="flex-1 text-xs text-[#7B5BF2] hover:text-[#9B7BFF] py-1.5 rounded-lg hover:bg-[#7B5BF2]/10 transition-colors">
                Editar
              </button>
              <button onClick={onDelete}
                className="flex-1 text-xs text-[#A0A0A8] hover:text-red-400 py-1.5 rounded-lg hover:bg-red-500/10 transition-colors">
                Eliminar
              </button>
            </div>
          )}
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
    </>
  )
}

export default function ProductsPage() {
  const t        = useTranslations('products')
  const tCommon  = useTranslations('common')
  const { user } = useAuth()
  const toast    = useToast()
  const confirm  = useConfirm()

  const [products, setProducts]       = useState<any[]>([])
  const [filter, setFilter]           = useState('')
  const [loading, setLoading]         = useState(true)
  const [showCreate, setShowCreate]   = useState(false)
  const [editProduct, setEditProduct] = useState<any>(null)
  const [bulkProduct, setBulkProduct] = useState<any>(null)

  const canWrite = user && canAccess(user.role, 'products.write')

  function loadProducts() {
    api.products.list().then(p => { setProducts(p); setLoading(false) })
  }

  useEffect(() => { loadProducts() }, [])

  async function handleDelete(product: any) {
    const ok = await confirm({
      title: 'Eliminar producto',
      message: `¿Eliminás "${product.name}"? Esta acción no se puede deshacer.`,
      confirmLabel: 'Eliminar', variant: 'danger',
    })
    if (!ok) return
    try {
      await api.products.delete(product.id)
      setProducts(prev => prev.filter(p => p.id !== product.id))
      toast.success('Producto eliminado', product.name)
    } catch (e: any) {
      toast.error('No se puede eliminar', e.message)
    }
  }

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(filter.toLowerCase()) ||
    p.sku.toLowerCase().includes(filter.toLowerCase()) ||
    (p.vertical ?? '').toLowerCase().includes(filter.toLowerCase())
  )

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-[#2F2E2E]">{t('title')}</h1>
          <p className="text-sm text-[#808085] mt-1">{t('subtitle', { count: products.length })}</p>
        </div>
        {canWrite && (
          <button onClick={() => setShowCreate(true)}
            className="bg-[#7B5BF2] hover:bg-[#7B5BF2] text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            + {tCommon('create')} producto
          </button>
        )}
      </div>

      <div className="mb-5">
        <input type="text" placeholder={t('search')}
          value={filter} onChange={e => setFilter(e.target.value)}
          className="w-full max-w-sm bg-white border border-[#D8E2F0] rounded-lg px-4 py-2 text-sm text-[#2F2E2E] placeholder-gray-600 focus:outline-none focus:border-gray-600" />
      </div>

      {loading ? (
        <div className="text-[#A0A0A8] text-sm">{tCommon('loading')}</div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {filtered.map((p: any) => (
            <ProductCard key={p.id} product={p} canWrite={!!canWrite}
              onEdit={() => setEditProduct(p)}
              onDelete={() => handleDelete(p)}
              onBulk={() => setBulkProduct(p)} />
          ))}
        </div>
      )}

      <CreateProductModal open={showCreate} onClose={() => setShowCreate(false)}
        onCreated={p => { setProducts(prev => [p, ...prev]); setShowCreate(false); toast.success('Producto creado', p.name) }} />

      {editProduct && (
        <EditProductModal open={!!editProduct} onClose={() => setEditProduct(null)}
          product={editProduct}
          onUpdated={updated => {
            setProducts(prev => prev.map(p => p.id === updated.id ? { ...p, ...updated } : p))
            setEditProduct(null)
            toast.success('Producto actualizado', updated.name)
          }} />
      )}

      {bulkProduct && (
        <BulkCreateAssetsModal open={!!bulkProduct} onClose={() => setBulkProduct(null)}
          product={bulkProduct}
          onCreated={result => {
            loadProducts()
            toast.success(`${result.created} assets creados`, result.productName)
            setBulkProduct(null)
          }} />
      )}
    </div>
  )
}
