'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
import { inputClass, selectClass } from '@/components/ui/FormField'
import { useToast } from '@/components/ui/Toast'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { useTranslations } from 'next-intl'

const ROLES = ['ADMIN', 'OPERATOR', 'VIEWER', 'EXPERIENCE']

const roleColor: Record<string, string> = {
  SUPER_ADMIN: 'text-yellow-400 bg-yellow-500/10',
  ADMIN:       'text-[#7B5BF2] bg-[#7B5BF2]/10',
  OPERATOR:    'text-emerald-400 bg-emerald-500/10',
  VIEWER:      'text-blue-400 bg-blue-500/10',
  EXPERIENCE:  'text-pink-400 bg-pink-500/10',
}

const COMMON_ICONS = ['👕','🏆','🎵','💊','💎','📦','🪪','🎖','🏅','🎪','🚀','⭐','🔑','🎯','🏭','🛍','📋','🎬','🎮','🏃','🌟','💡','🔖','📌']

type Tab = 'organization' | 'verticals' | 'categories' | 'suppliers' | 'users'

export default function SettingsPage() {
  const t = useTranslations('settings')
  const { user }      = useAuth()
  const [tab, setTab] = useState<Tab>('organization')
  const toast   = useToast()
  const confirm = useConfirm()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving]   = useState(false)

  // Org
  const [orgName, setOrgName] = useState('')
  const [logoUrl, setLogoUrl] = useState('')

  // Verticals
  const [verticals, setVerticals]       = useState<any[]>([])
  const [showNewVertical, setShowNewVertical] = useState(false)
  const [editingVertical, setEditingVertical] = useState<string | null>(null)
  const [newVertical, setNewVertical]   = useState({ slug: '', name: '', icon: '◈' })
  const [editVerticalData, setEditVerticalData] = useState<Record<string, { name: string; icon: string }>>({})
  const [showInactive, setShowInactive] = useState(false)

  // Categories
  const [categories, setCategories]     = useState<any[]>([])
  const [catVertical, setCatVertical]   = useState('')
  const [catName, setCatName]           = useState('')
  const [editingCat, setEditingCat]     = useState<string | null>(null)
  const [editCatName, setEditCatName]   = useState('')
  const [catError, setCatError]         = useState('')

  // Users
  const [users, setUsers]               = useState<any[]>([])
  const [suppliers, setSuppliers]       = useState<any[]>([])
  const [showNewSupplier, setShowNewSupplier] = useState(false)
  const [editSupplier, setEditSupplier] = useState<any>(null)
  const [supplierForm, setSupplierForm] = useState({ name: '', contactName: '', email: '', phone: '', taxId: '', address: '', notes: '' })
  const [showNewUser, setShowNewUser]   = useState(false)
  const [newUser, setNewUser]           = useState({ name: '', email: '', role: 'OPERATOR', password: 'cap2026!', allowedVerticals: [] as string[] })
  const [editUser, setEditUser]         = useState<any>(null)
  const [editUserForm, setEditUserForm] = useState({ name: '', role: '', password: '', allowedVerticals: [] as string[] })

  useEffect(() => {
    Promise.all([
      api.settings.get(),
      api.settings.verticals(true),
      api.settings.categories(),
      api.settings.users(),
      api.settings.suppliers(),
    ]).then(([s, v, c, u, sup]) => {
      setOrgName(s?.org_name ?? '')
      setLogoUrl(s?.logo_url ?? '')
      setVerticals(v)
      setCatVertical(v.filter((x: any) => x.active)[0]?.slug ?? '')
      setCategories(c)
      setUsers(u)
      setSuppliers(sup)
      setLoading(false)
    })
  }, [])

  // ----------------------------------------------------------------
  // Org
  // ----------------------------------------------------------------
  async function saveOrg() {
    setSaving(true)
    try {
      await api.settings.update({ logoUrl: logoUrl || undefined })
      toast.success('Configuración guardada')
    } catch (e: any) { toast.error('Error', e.message) }
    setSaving(false)
  }

  // ----------------------------------------------------------------
  // Verticals
  // ----------------------------------------------------------------
  async function createVertical() {
    if (!newVertical.slug || !newVertical.name) return
    try {
      const v = await api.settings.createVertical(newVertical)
      setVerticals(prev => [...prev, v])
      setNewVertical({ slug: '', name: '', icon: '◈' })
      setShowNewVertical(false)
    } catch (e: any) { toast.error('Error', e.message) }
  }

  async function saveVertical(id: string) {
    const data = editVerticalData[id]
    if (!data) return
    try {
      const updated = await api.settings.updateVertical(id, data)
      setVerticals(prev => prev.map(v => v.id === id ? { ...v, ...updated } : v))
      setEditingVertical(null)
    } catch (e: any) { toast.error('Error', e.message) }
  }

  async function toggleVerticalActive(v: any) {
    try {
      const updated = await api.settings.updateVertical(v.id, { active: !v.active })
      setVerticals(prev => prev.map(x => x.id === v.id ? { ...x, active: !v.active } : x))
    } catch (e: any) { toast.error('Error', e.message) }
  }

  async function deleteVertical(id: string) {
    if (!confirm('¿Eliminar vertical? Solo es posible si no tiene productos ni categorías.')) return
    try {
      await api.settings.deleteVertical(id)
      setVerticals(prev => prev.filter(v => v.id !== id))
    } catch (e: any) { toast.error('Error', e.message) }
  }

  function startEditVertical(v: any) {
    setEditingVertical(v.id)
    setEditVerticalData(prev => ({ ...prev, [v.id]: { name: v.name, icon: v.icon } }))
  }

  // ----------------------------------------------------------------
  // Categories
  // ----------------------------------------------------------------
  async function addCategory() {
    if (!catName.trim() || !catVertical) return
    setCatError('')
    try {
      const c = await api.settings.createCategory({ vertical: catVertical, name: catName.trim() })
      setCategories(prev => [...prev, c])
      setCatName('')
    } catch (e: any) {
      setCatError(e.message.includes('409') || e.message.includes('Ya existe')
        ? `Ya existe "${catName}" en este vertical`
        : e.message)
    }
  }

  async function saveCategory(id: string) {
    if (!editCatName.trim()) return
    setCatError('')
    try {
      const updated = await api.settings.updateCategory(id, { name: editCatName.trim() })
      setCategories(prev => prev.map(c => c.id === id ? { ...c, name: updated.name } : c))
      setEditingCat(null)
    } catch (e: any) {
      setCatError(e.message.includes('409') || e.message.includes('Ya existe')
        ? `Ya existe "${editCatName}" en este vertical`
        : e.message)
    }
  }

  async function deleteCategory(id: string) {
    try {
      await api.settings.deleteCategory(id)
      setCategories(prev => prev.filter(c => c.id !== id))
    } catch (e: any) { toast.error('Error', e.message) }
  }

  // ----------------------------------------------------------------
  // Users
  // ----------------------------------------------------------------
  async function updateUserRole(id: string, role: string) {
    try {
      await api.settings.updateUser(id, { role })
      setUsers(prev => prev.map(u => u.id === id ? { ...u, role } : u))
    } catch (e: any) { toast.error('Error', e.message) }
  }

  async function toggleUserActive(id: string, active: boolean) {
    try {
      await api.settings.updateUser(id, { active: !active })
      setUsers(prev => prev.map(u => u.id === id ? { ...u, active: !active } : u))
    } catch (e: any) { toast.error('Error', e.message) }
  }

  async function createUser() {
    try {
      const u = await api.settings.createUser(newUser)
      setUsers(prev => [...prev, u])
      setShowNewUser(false)
      setNewUser({ name: '', email: '', role: 'OPERATOR', password: 'cap2026!', allowedVerticals: [] })
      toast.success('Usuario creado', newUser.email)
    } catch (e: any) { toast.error('Error', e.message) }
  }

  function startEditUser(u: any) {
    setEditUser(u)
    setEditUserForm({ name: u.name, role: u.role, password: '', allowedVerticals: u.allowed_verticals ?? [] })
  }

  async function saveEditUser() {
    if (!editUser) return
    try {
      const dto: any = {
        name:             editUserForm.name,
        role:             editUserForm.role,
        allowedVerticals: editUserForm.allowedVerticals,
      }
      if (editUserForm.password) dto.password = editUserForm.password
      const u = await api.settings.updateUser(editUser.id, dto)
      setUsers(prev => prev.map(x => x.id === u.id ? u : x))
      setEditUser(null)
      toast.success('Usuario actualizado', u.email)
    } catch (e: any) { toast.error('Error', e.message) }
  }

  function toggleVertical(form: any, setForm: any, slug: string) {
    setForm((prev: any) => ({
      ...prev,
      allowedVerticals: prev.allowedVerticals.includes(slug)
        ? prev.allowedVerticals.filter((v: string) => v !== slug)
        : [...prev.allowedVerticals, slug]
    }))
  }

  const catsByVertical = categories.reduce((acc: Record<string, any[]>, c) => {
    if (!acc[c.vertical]) acc[c.vertical] = []
    acc[c.vertical].push(c)
    return acc
  }, {})

  const activeVerticals = verticals.filter(v => v.active)
  const displayVerticals = showInactive ? verticals : verticals.filter(v => v.active)

  const tabs: { key: Tab; label: string; icon: string }[] = [
    { key: 'organization', label: t('organization'), icon: '🏢' },
    { key: 'verticals',    label: t('verticals'),    icon: '◈'  },
    { key: 'categories',   label: t('categories'),   icon: '⊞'  },
    { key: 'suppliers',    label: 'Proveedores',      icon: '🚚' },
    { key: 'users',        label: t('users'),         icon: '👥' },
  ]

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="text-[#A0A0A8] text-sm">Cargando...</div>
    </div>
  )

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-[#2F2E2E]">{t('title')}</h1>
        <p className="text-sm text-[#808085] mt-1">{t('subtitle')}</p>
      </div>

      <div className="flex gap-1 mb-8 bg-white border border-[#D8E2F0] rounded-xl p-1 w-fit">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === t.key ? 'bg-[#7B5BF2] text-white' : 'text-[#808085] hover:text-[#2F2E2E]'
            }`}>
            <span>{t.icon}</span>{t.label}
          </button>
        ))}
      </div>

      {/* ── ORGANIZATION ── */}
      {tab === 'organization' && (
        <div className="bg-white border border-[#D8E2F0] rounded-xl p-6 space-y-5">
          <h2 className="text-sm font-medium text-[#4A4A50]">Datos de la organización</h2>
          <div>
            <label className="block text-xs font-medium text-[#808085] mb-1.5">Nombre</label>
            <input className={inputClass} value={orgName} disabled />
            <p className="text-xs text-[#A0A0A8] mt-1">El nombre no se puede cambiar desde aquí.</p>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#808085] mb-1.5">URL de logo</label>
            <input className={inputClass} value={logoUrl}
              onChange={e => setLogoUrl(e.target.value)}
              placeholder="https://ejemplo.com/logo.png" />
            {logoUrl && (
              <div className="mt-2 w-20 h-20 rounded-xl overflow-hidden border border-[#D8E2F0]">
                <img src={logoUrl} alt="logo" className="w-full h-full object-contain"
                  onError={e => (e.currentTarget.style.display = 'none')} />
              </div>
            )}
          </div>
          <button onClick={saveOrg} disabled={saving}
            className="bg-[#7B5BF2] hover:bg-[#7B5BF2] disabled:opacity-50 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            {saving ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      )}

      {/* ── VERTICALS ── */}
      {tab === 'verticals' && (
        <div className="space-y-4">

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-xs text-[#A0A0A8]">{verticals.length} verticales</span>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={showInactive} onChange={e => setShowInactive(e.target.checked)}
                  className="accent-indigo-500" />
                <span className="text-xs text-[#808085]">Mostrar inactivas</span>
              </label>
            </div>
            <button onClick={() => setShowNewVertical(true)}
              className="bg-[#7B5BF2] hover:bg-[#7B5BF2] text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
              + Nueva vertical
            </button>
          </div>

          {/* New vertical form */}
          {showNewVertical && (
            <div className="bg-white border border-[#7B5BF2]/30 rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-medium text-[#4A4A50]">Nueva vertical</h3>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#808085] mb-1.5">
                    Slug <span className="text-[#A0A0A8]">(único, sin espacios)</span>
                  </label>
                  <input className={inputClass} value={newVertical.slug}
                    onChange={e => setNewVertical(p => ({ ...p, slug: e.target.value.toLowerCase().replace(/\s/g, '_') }))}
                    placeholder="mi_vertical" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#808085] mb-1.5">Nombre</label>
                  <input className={inputClass} value={newVertical.name}
                    onChange={e => setNewVertical(p => ({ ...p, name: e.target.value }))}
                    placeholder="Mi Vertical" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#808085] mb-1.5">Ícono</label>
                  <input className={inputClass} value={newVertical.icon}
                    onChange={e => setNewVertical(p => ({ ...p, icon: e.target.value }))}
                    placeholder="◈" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#808085] mb-2">Íconos sugeridos</label>
                <div className="flex flex-wrap gap-2">
                  {COMMON_ICONS.map(icon => (
                    <button key={icon} type="button"
                      onClick={() => setNewVertical(p => ({ ...p, icon }))}
                      className={`text-lg w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
                        newVertical.icon === icon ? 'bg-[#7B5BF2]' : 'bg-[#F4F7FC] hover:bg-[#E2EAF4]'
                      }`}>{icon}</button>
                  ))}
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setShowNewVertical(false)}
                  className="flex-1 bg-[#F4F7FC] hover:bg-[#E2EAF4] text-[#4A4A50] text-sm font-medium py-2 rounded-lg transition-colors">
                  Cancelar
                </button>
                <button onClick={createVertical}
                  className="flex-1 bg-[#7B5BF2] hover:bg-[#7B5BF2] text-white text-sm font-medium py-2 rounded-lg transition-colors">
                  Crear vertical
                </button>
              </div>
            </div>
          )}

          {/* Verticals list */}
          <div className="space-y-2">
            {displayVerticals.map(v => (
              <div key={v.id}
                className={`bg-white border rounded-xl p-4 transition-colors ${
                  v.active ? 'border-[#D8E2F0]' : 'border-[#E2EAF4] opacity-60'
                }`}>
                {editingVertical === v.id ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#808085] mb-1">Nombre</label>
                        <input className={inputClass}
                          value={editVerticalData[v.id]?.name ?? v.name}
                          onChange={e => setEditVerticalData(prev => ({
                            ...prev, [v.id]: { ...prev[v.id], name: e.target.value }
                          }))} />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#808085] mb-1">Ícono</label>
                        <input className={inputClass}
                          value={editVerticalData[v.id]?.icon ?? v.icon}
                          onChange={e => setEditVerticalData(prev => ({
                            ...prev, [v.id]: { ...prev[v.id], icon: e.target.value }
                          }))} />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#808085] mb-1">Preview</label>
                        <div className="flex items-center gap-2 h-9">
                          <span className="text-xl">{editVerticalData[v.id]?.icon ?? v.icon}</span>
                          <span className="text-sm text-[#4A4A50]">{editVerticalData[v.id]?.name ?? v.name}</span>
                        </div>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#808085] mb-2">Íconos sugeridos</label>
                      <div className="flex flex-wrap gap-1.5">
                        {COMMON_ICONS.map(icon => (
                          <button key={icon} type="button"
                            onClick={() => setEditVerticalData(prev => ({ ...prev, [v.id]: { ...prev[v.id], icon } }))}
                            className={`text-base w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                              editVerticalData[v.id]?.icon === icon ? 'bg-[#7B5BF2]' : 'bg-[#F4F7FC] hover:bg-[#E2EAF4]'
                            }`}>{icon}</button>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => setEditingVertical(null)}
                        className="flex-1 bg-[#F4F7FC] hover:bg-[#E2EAF4] text-[#4A4A50] text-xs font-medium py-1.5 rounded-lg transition-colors">
                        Cancelar
                      </button>
                      <button onClick={() => saveVertical(v.id)}
                        className="flex-1 bg-[#7B5BF2] hover:bg-[#7B5BF2] text-white text-xs font-medium py-1.5 rounded-lg transition-colors">
                        Guardar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{v.icon}</span>
                      <div>
                        <div className="text-sm font-medium text-[#2F2E2E]">{v.name}</div>
                        <div className="text-xs text-[#A0A0A8] font-mono">{v.slug}</div>
                      </div>
                      {!v.active && (
                        <span className="text-xs text-[#A0A0A8] bg-[#F4F7FC] px-2 py-0.5 rounded">Inactiva</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => startEditVertical(v)}
                        className="text-xs text-[#808085] hover:text-[#4A4A50] px-2 py-1 rounded hover:bg-[#F4F7FC] transition-colors">
                        Editar
                      </button>
                      <button onClick={() => toggleVerticalActive(v)}
                        className={`text-xs px-2 py-1 rounded transition-colors ${
                          v.active
                            ? 'text-[#808085] hover:text-yellow-400 hover:bg-yellow-500/10'
                            : 'text-[#808085] hover:text-emerald-400 hover:bg-emerald-500/10'
                        }`}>
                        {v.active ? 'Desactivar' : 'Activar'}
                      </button>
                      <button onClick={() => deleteVertical(v.id)}
                        className="text-xs text-[#A0A0A8] hover:text-red-400 px-2 py-1 rounded hover:bg-red-500/10 transition-colors">
                        Eliminar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── CATEGORIES ── */}
      {tab === 'categories' && (
        <div className="space-y-4">

          {/* Add */}
          <div className="bg-white border border-[#D8E2F0] rounded-xl p-5">
            <h2 className="text-sm font-medium text-[#4A4A50] mb-4">Agregar categoría</h2>
            <div className="flex gap-3">
              <select className={`${selectClass} w-52`} value={catVertical}
                onChange={e => { setCatVertical(e.target.value); setCatError('') }}>
                <option value="">Seleccioná vertical</option>
                {activeVerticals.map(v => (
                  <option key={v.slug} value={v.slug}>{v.icon} {v.name}</option>
                ))}
              </select>
              <input className={`${inputClass} flex-1`} value={catName}
                onChange={e => { setCatName(e.target.value); setCatError('') }}
                onKeyDown={e => e.key === 'Enter' && addCategory()}
                placeholder="Nombre de la categoría..." />
              <button onClick={addCategory} disabled={!catName.trim() || !catVertical}
                className="bg-[#7B5BF2] hover:bg-[#7B5BF2] disabled:opacity-40 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors whitespace-nowrap">
                + Agregar
              </button>
            </div>
            {catError && <p className="text-xs text-red-400 mt-2">{catError}</p>}
          </div>

          {/* Categories by vertical */}
          <div className="grid grid-cols-2 gap-4">
            {activeVerticals.map(v => {
              const cats = catsByVertical[v.slug] ?? []
              return (
                <div key={v.slug} className="bg-white border border-[#D8E2F0] rounded-xl p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <span>{v.icon}</span>
                    <span className="text-xs font-medium text-[#808085]">{v.name}</span>
                    <span className="text-xs text-[#A0A0A8]">({cats.length})</span>
                  </div>
                  <div className="space-y-1">
                    {cats.map((c: any) => (
                      <div key={c.id} className="flex items-center justify-between py-1 group">
                        {editingCat === c.id ? (
                          <div className="flex items-center gap-2 w-full">
                            <input className={`${inputClass} flex-1 text-xs py-1`}
                              value={editCatName}
                              onChange={e => { setEditCatName(e.target.value); setCatError('') }}
                              onKeyDown={e => e.key === 'Enter' && saveCategory(c.id)}
                              autoFocus />
                            <button onClick={() => saveCategory(c.id)}
                              className="text-xs text-[#7B5BF2] hover:text-[#9B7BFF] px-2">✓</button>
                            <button onClick={() => setEditingCat(null)}
                              className="text-xs text-[#A0A0A8] hover:text-[#808085] px-1">✕</button>
                          </div>
                        ) : (
                          <>
                            <span className="text-sm text-[#4A4A50]">{c.name}</span>
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => { setEditingCat(c.id); setEditCatName(c.name); setCatError('') }}
                                className="text-xs text-[#808085] hover:text-[#4A4A50] px-1.5 py-0.5 rounded hover:bg-[#F4F7FC]">
                                Editar
                              </button>
                              <button onClick={() => deleteCategory(c.id)}
                                className="text-xs text-[#A0A0A8] hover:text-red-400 px-1.5 py-0.5 rounded hover:bg-red-500/10">
                                ×
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                    {cats.length === 0 && (
                      <div className="text-xs text-[#A0A0A8] py-2">Sin categorías</div>
                    )}
                  </div>
                  {catError && editingCat && cats.some((c: any) => c.id === editingCat) && (
                    <p className="text-xs text-red-400 mt-1">{catError}</p>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ── SUPPLIERS ── */}
      {tab === 'suppliers' && (
        <div className="space-y-4">
          {(showNewSupplier || editSupplier) ? (
            <div className="bg-white border border-[#D8E2F0] rounded-xl p-5 space-y-4">
              <div className="text-sm font-medium text-[#2F2E2E]">
                {editSupplier ? `Editar proveedor — ${editSupplier.name}` : 'Nuevo proveedor'}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#808085] mb-1.5">Nombre *</label>
                  <input className={inputClass} value={supplierForm.name}
                    onChange={e => setSupplierForm(p => ({ ...p, name: e.target.value }))}
                    placeholder="Proveedor SA" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#808085] mb-1.5">Contacto</label>
                  <input className={inputClass} value={supplierForm.contactName}
                    onChange={e => setSupplierForm(p => ({ ...p, contactName: e.target.value }))}
                    placeholder="Juan Pérez" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#808085] mb-1.5">Email</label>
                  <input type="email" className={inputClass} value={supplierForm.email}
                    onChange={e => setSupplierForm(p => ({ ...p, email: e.target.value }))}
                    placeholder="ventas@proveedor.com" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#808085] mb-1.5">Teléfono</label>
                  <input className={inputClass} value={supplierForm.phone}
                    onChange={e => setSupplierForm(p => ({ ...p, phone: e.target.value }))}
                    placeholder="+54 11 1234-5678" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#808085] mb-1.5">CUIT / Tax ID</label>
                  <input className={inputClass} value={supplierForm.taxId}
                    onChange={e => setSupplierForm(p => ({ ...p, taxId: e.target.value }))}
                    placeholder="30-12345678-9" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#808085] mb-1.5">Dirección</label>
                  <input className={inputClass} value={supplierForm.address}
                    onChange={e => setSupplierForm(p => ({ ...p, address: e.target.value }))}
                    placeholder="Av. Corrientes 1234, CABA" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#808085] mb-1.5">Notas</label>
                <textarea className={`${inputClass} resize-none`} rows={2}
                  value={supplierForm.notes}
                  onChange={e => setSupplierForm(p => ({ ...p, notes: e.target.value }))}
                  placeholder="Observaciones, condiciones de pago, etc." />
              </div>
              <div className="flex gap-3">
                <button onClick={() => { setShowNewSupplier(false); setEditSupplier(null); setSupplierForm({ name: '', contactName: '', email: '', phone: '', taxId: '', address: '', notes: '' }) }}
                  className="flex-1 py-2 rounded-lg text-sm border border-[#D8E2F0] text-[#4A4A50] hover:bg-[#F4F7FC] transition-colors">
                  Cancelar
                </button>
                <button onClick={async () => {
                  if (!supplierForm.name.trim()) return
                  try {
                    if (editSupplier) {
                      const s = await api.settings.updateSupplier(editSupplier.id, supplierForm)
                      setSuppliers(prev => prev.map(x => x.id === s.id ? s : x))
                      toast.success('Proveedor actualizado', s.name)
                    } else {
                      const s = await api.settings.createSupplier(supplierForm)
                      setSuppliers(prev => [...prev, s])
                      toast.success('Proveedor creado', s.name)
                    }
                    setShowNewSupplier(false)
                    setEditSupplier(null)
                    setSupplierForm({ name: '', contactName: '', email: '', phone: '', taxId: '', address: '', notes: '' })
                  } catch (e: any) { toast.error('Error', e.message) }
                }}
                  disabled={!supplierForm.name.trim()}
                  className="flex-1 py-2 rounded-lg text-sm text-white font-medium disabled:opacity-40 transition-colors"
                  style={{ backgroundColor: '#7B5BF2' }}>
                  {editSupplier ? 'Guardar cambios' : 'Crear proveedor'}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex justify-end">
              <button onClick={() => setShowNewSupplier(true)}
                className="text-white text-sm font-medium px-4 py-2 rounded-lg"
                style={{ backgroundColor: '#7B5BF2' }}>
                + Nuevo proveedor
              </button>
            </div>
          )}

          <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden">
            {suppliers.length === 0 ? (
              <div className="text-center py-10 text-sm text-[#A0A0A8]">Sin proveedores</div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[#D8E2F0]">
                    <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Nombre</th>
                    <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Contacto</th>
                    <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">CUIT</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {suppliers.map((s: any) => (
                    <tr key={s.id} className="border-b border-[#E2EAF4] hover:bg-[#F4F7FC]/50 transition-colors">
                      <td className="px-5 py-3">
                        <div className="text-sm text-[#2F2E2E]">{s.name}</div>
                        {s.address && <div className="text-xs text-[#A0A0A8]">{s.address}</div>}
                      </td>
                      <td className="px-5 py-3">
                        {s.contact_name && <div className="text-xs text-[#4A4A50]">{s.contact_name}</div>}
                        {s.email && <div className="text-xs text-[#A0A0A8]">{s.email}</div>}
                        {s.phone && <div className="text-xs text-[#A0A0A8]">{s.phone}</div>}
                      </td>
                      <td className="px-5 py-3">
                        <span className="text-xs font-mono text-[#4A4A50]">{s.tax_id ?? '—'}</span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex gap-3">
                          <button onClick={() => {
                            setEditSupplier(s)
                            setSupplierForm({ name: s.name, contactName: s.contact_name ?? '', email: s.email ?? '', phone: s.phone ?? '', taxId: s.tax_id ?? '', address: s.address ?? '', notes: s.notes ?? '' })
                          }}
                            className="text-xs text-[#7B5BF2] hover:text-[#6A4AE0] transition-colors">
                            Editar
                          </button>
                          <button onClick={async () => {
                            const ok = await confirm({ title: 'Eliminar proveedor', message: `¿Eliminás "${s.name}"?`, confirmLabel: 'Eliminar', variant: 'danger' })
                            if (!ok) return
                            try {
                              await api.settings.deleteSupplier(s.id)
                              setSuppliers(prev => prev.filter(x => x.id !== s.id))
                              toast.success('Proveedor eliminado')
                            } catch (e: any) { toast.error('Error', e.message) }
                          }}
                            className="text-xs text-[#A0A0A8] hover:text-red-500 transition-colors">
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ── USERS ── */}
      {tab === 'users' && (
        <div className="space-y-4">

          {/* New user / Edit user form */}
          {(showNewUser || editUser) && (
            <div className="bg-white border border-[#D8E2F0] rounded-xl p-5 space-y-4">
              <h2 className="text-sm font-medium text-[#2F2E2E]">
                {editUser ? `Editar usuario — ${editUser.email}` : 'Nuevo usuario'}
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#808085] mb-1.5">Nombre</label>
                  <input className={inputClass}
                    value={editUser ? editUserForm.name : newUser.name}
                    onChange={e => editUser
                      ? setEditUserForm(p => ({ ...p, name: e.target.value }))
                      : setNewUser(p => ({ ...p, name: e.target.value }))}
                    placeholder="Carlos Mendoza" />
                </div>
                {!editUser && (
                  <div>
                    <label className="block text-xs font-medium text-[#808085] mb-1.5">Email</label>
                    <input type="email" className={inputClass} value={newUser.email}
                      onChange={e => setNewUser(p => ({ ...p, email: e.target.value }))}
                      placeholder="carlos@empresa.com" />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-[#808085] mb-1.5">Rol</label>
                  <select className={selectClass}
                    value={editUser ? editUserForm.role : newUser.role}
                    onChange={e => editUser
                      ? setEditUserForm(p => ({ ...p, role: e.target.value }))
                      : setNewUser(p => ({ ...p, role: e.target.value }))}>
                    {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#808085] mb-1.5">
                    {editUser ? 'Nueva contraseña (dejar vacío para no cambiar)' : 'Password inicial'}
                  </label>
                  <input className={inputClass}
                    value={editUser ? editUserForm.password : newUser.password}
                    onChange={e => editUser
                      ? setEditUserForm(p => ({ ...p, password: e.target.value }))
                      : setNewUser(p => ({ ...p, password: e.target.value }))}
                    placeholder={editUser ? '••••••••' : 'cap2026!'} />
                </div>
              </div>

              {/* Verticales permitidos */}
              <div>
                <label className="block text-xs font-medium text-[#808085] mb-2">
                  Verticales permitidos
                  <span className="ml-2 font-normal text-[#A0A0A8]">
                    {(editUser ? editUserForm.allowedVerticals : newUser.allowedVerticals).length === 0
                      ? '— sin restricción (acceso a todos)'
                      : `— ${(editUser ? editUserForm.allowedVerticals : newUser.allowedVerticals).length} seleccionado/s`}
                  </span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {verticals.map(v => {
                    const selected = editUser
                      ? editUserForm.allowedVerticals.includes(v.slug)
                      : newUser.allowedVerticals.includes(v.slug)
                    return (
                      <button key={v.slug} type="button"
                        onClick={() => editUser
                          ? toggleVertical(editUserForm, setEditUserForm, v.slug)
                          : toggleVertical(newUser, setNewUser, v.slug)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors"
                        style={{
                          backgroundColor: selected ? '#7B5BF2' : '#F4F7FC',
                          borderColor:     selected ? '#7B5BF2' : '#D8E2F0',
                          color:           selected ? '#FFFFFF'  : '#4A4A50',
                        }}>
                        <span>{v.icon}</span>
                        {v.name}
                        {selected && <span className="ml-1">✓</span>}
                      </button>
                    )
                  })}
                </div>
                <p className="text-xs text-[#A0A0A8] mt-2">
                  Dejá sin seleccionar para dar acceso a todos los verticales. ADMIN siempre tiene acceso completo.
                </p>
              </div>

              <div className="flex gap-3">
                <button onClick={() => { setShowNewUser(false); setEditUser(null) }}
                  className="flex-1 bg-[#F4F7FC] hover:bg-[#E2EAF4] text-[#4A4A50] text-sm font-medium py-2 rounded-lg transition-colors">
                  Cancelar
                </button>
                <button onClick={editUser ? saveEditUser : createUser}
                  className="flex-1 text-white text-sm font-medium py-2 rounded-lg transition-colors"
                  style={{ backgroundColor: '#7B5BF2' }}>
                  {editUser ? 'Guardar cambios' : 'Crear usuario'}
                </button>
              </div>
            </div>
          )}

          {!showNewUser && !editUser && (
            <div className="flex justify-end">
              <button onClick={() => setShowNewUser(true)}
                className="text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
                style={{ backgroundColor: '#7B5BF2' }}>
                + Nuevo usuario
              </button>
            </div>
          )}

          {/* Users table */}
          <div className="bg-white border border-[#D8E2F0] rounded-xl overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#D8E2F0]">
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Usuario</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Rol</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Verticales</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Estado</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#808085]">Creado</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {users.map((u: any) => (
                  <tr key={u.id} className="border-b border-[#E2EAF4] hover:bg-[#F4F7FC]/50 transition-colors">
                    <td className="px-5 py-3">
                      <div className="text-sm text-[#2F2E2E]">{u.name}</div>
                      <div className="text-xs text-[#A0A0A8]">{u.email}</div>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor: u.role === 'ADMIN' ? '#EDE9FE' : u.role === 'OPERATOR' ? '#D1FAE5' : '#EFF6FF',
                          color:           u.role === 'ADMIN' ? '#6D28D9' : u.role === 'OPERATOR' ? '#065F46' : '#1E40AF',
                        }}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      {(!u.allowed_verticals || u.allowed_verticals.length === 0) ? (
                        <span className="text-xs text-[#A0A0A8]">Todos</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {u.allowed_verticals.map((v: string) => (
                            <span key={v} className="text-xs px-1.5 py-0.5 rounded"
                              style={{ backgroundColor: '#EDE9FE', color: '#6D28D9' }}>
                              {v}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <span className={`text-xs font-medium ${u.active ? 'text-emerald-600' : 'text-[#A0A0A8]'}`}>
                        {u.active ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs text-[#A0A0A8]">
                        {new Date(u.created_at).toLocaleDateString('es-AR')}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex gap-2">
                        <button onClick={() => startEditUser(u)}
                          className="text-xs text-[#7B5BF2] hover:text-[#6A4AE0] transition-colors">
                          Editar
                        </button>
                        {u.id !== user?.id && (
                          <button onClick={async () => {
                            try {
                              const updated = await api.settings.updateUser(u.id, { active: !u.active })
                              setUsers(prev => prev.map(x => x.id === updated.id ? updated : x))
                            } catch (e: any) { toast.error('Error', e.message) }
                          }}
                            className="text-xs text-[#A0A0A8] hover:text-[#808085] transition-colors">
                            {u.active ? 'Desactivar' : 'Activar'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
