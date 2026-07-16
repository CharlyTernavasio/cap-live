const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

function getToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('cap_token')
}

async function req<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getToken()
  const res = await fetch(`${BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...options,
  })
  if (res.status === 401) {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('cap_token')
      localStorage.removeItem('cap_user')
      window.location.href = '/login'
    }
    throw new Error('Unauthorized')
  }
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}))
    throw new Error(errBody.message || `API error ${res.status}: ${path}`)
  }
  return res.json()
}

export const api = {
  products: {
    list:   (vertical?: string) => req<any[]>(`/products${vertical ? `?vertical=${vertical}` : ''}`),
    get:    (id: string)        => req<any>(`/products/${id}`),
    stock:  (id: string)        => req<any>(`/products/${id}/stock`),
    create: (data: any)         => req<any>('/products', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => req<any>(`/products/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string)        => req<any>(`/products/${id}`, { method: 'DELETE' }),
  },
  assets: {
    list:     (params?: Record<string,string>) => req<any[]>(`/assets${params ? '?' + new URLSearchParams(params) : ''}`),
    get:      (id: string)                     => req<any>(`/assets/${id}`),
    timeline: (id: string)                     => req<any[]>(`/assets/${id}/timeline`),
    create:   (data: any)                      => req<any>('/assets', { method: 'POST', body: JSON.stringify(data) }),
    update:   (id: string, data: any)          => req<any>(`/assets/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete:   (id: string)                     => req<any>(`/assets/${id}`, { method: 'DELETE' }),
    bulkCreate: (data: any)                  => req<any>('/assets/bulk', { method: 'POST', body: JSON.stringify(data) }),
  },
  identifiers: {
    resolve:    (value: string, type?: string) => req<any>(`/identifiers/resolve?value=${encodeURIComponent(value)}${type ? `&type=${type}` : ''}`),
    byAsset:    (assetId: string)              => req<any[]>(`/identifiers/asset/${assetId}`),
    create:     (data: any)                    => req<any>('/identifiers', { method: 'POST', body: JSON.stringify(data) }),
    deactivate: (id: string)                   => req<any>(`/identifiers/${id}/deactivate`, { method: 'PATCH' }),
  },
  locations: {
    list:   ()           => req<any[]>('/locations'),
    get:    (id: string) => req<any>(`/locations/${id}`),
    create: (data: any)  => req<any>('/locations', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => req<any>(`/locations/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  },
  inventory: {
    sessions:      ()           => req<any[]>('/inventory/sessions'),
    createSession: (data: any)  => req<any>('/inventory/sessions', { method: 'POST', body: JSON.stringify(data) }),
    result:        (id: string) => req<any>(`/inventory/sessions/${id}/result`),
    closeSession:  (id: string) => req<any>(`/inventory/sessions/${id}/close`, { method: 'PATCH' }),
  },
  campaigns: {
    list:         ()                            => req<any[]>('/campaigns'),
    get:          (id: string)                  => req<any>(`/campaigns/${id}`),
    create:       (data: any)                   => req<any>('/campaigns', { method: 'POST', body: JSON.stringify(data) }),
    update:       (id: string, data: any)       => req<any>(`/campaigns/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    addAsset:     (id: string, data: any)       => req<any>(`/campaigns/${id}/assets`, { method: 'POST', body: JSON.stringify(data) }),
    addByProduct: (id: string, data: any)       => req<any>(`/campaigns/${id}/assets/by-product`, { method: 'POST', body: JSON.stringify(data) }),
    removeAsset:  (id: string, assetId: string) => req<any>(`/campaigns/${id}/assets/${assetId}`, { method: 'DELETE' }),
    createReward: (id: string, data: any)       => req<any>(`/campaigns/${id}/rewards`, { method: 'POST', body: JSON.stringify(data) }),
    updateReward: (rewardId: string, data: any) => req<any>(`/campaigns/rewards/${rewardId}`, { method: 'PATCH', body: JSON.stringify(data) }),
    deleteReward: (rewardId: string)            => req<any>(`/campaigns/rewards/${rewardId}`, { method: 'DELETE' }),
  },
  engagement: {
    tap:    (data: any)  => req<any>('/engagement/tap', { method: 'POST', body: JSON.stringify(data) }),
    events: (limit = 50) => req<any[]>(`/engagement/events?limit=${limit}`),
  },
  readEvents: {
    recent:  (limit = 50) => req<any[]>(`/read-events?limit=${limit}`),
    process: (data: any)  => req<any>('/read-events/process', { method: 'POST', body: JSON.stringify(data) }),
  },
  parties: {
    list:   (type?: string) => req<any[]>(`/parties${type ? `?partyType=${type}` : ''}`),
    create: (data: any)     => req<any>('/parties', { method: 'POST', body: JSON.stringify(data) }),
    detail: (id: string)    => req<any>(`/parties/${id}/detail`),
    update: (id: string, data: any) => req<any>(`/parties/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  },
  ownership: {
    assign:      (data: any)  => req<any>('/ownership/assign', { method: 'POST', body: JSON.stringify(data) }),
    byAsset:     (id: string) => req<any[]>(`/ownership/asset/${id}`),
    activeOwner: (id: string) => req<any>(`/ownership/asset/${id}/active`),
  },
  auth: {
    me:    () => req<any>('/auth/me'),
    users: () => req<any[]>('/auth/users'),
  },
  settings: {
    verticals:        (i?: boolean) => req<any[]>(`/settings/verticals${i ? '?includeInactive=true' : ''}`),
    createVertical:   (data: any)  => req<any>('/settings/verticals', { method: 'POST', body: JSON.stringify(data) }),
    updateVertical:   (id: string, data: any) => req<any>(`/settings/verticals/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    deleteVertical:   (id: string) => req<any>(`/settings/verticals/${id}`, { method: 'DELETE' }),
    updateCategory:   (id: string, data: any) => req<any>(`/settings/categories/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    get:              ()           => req<any>('/settings'),
    update:           (data: any)  => req<any>('/settings', { method: 'PATCH', body: JSON.stringify(data) }),
    categories:       (v?: string) => req<any[]>(`/settings/categories${v ? `?vertical=${v}` : ''}`),
    categorySchema:   (id: string) => req<any>(`/settings/categories/${id}`),
    createCategory:   (data: any)  => req<any>('/settings/categories', { method: 'POST', body: JSON.stringify(data) }),
    deleteCategory:   (id: string) => req<any>(`/settings/categories/${id}`, { method: 'DELETE' }),
    users:            ()           => req<any[]>('/settings/users'),
    createUser:       (data: any)  => req<any>('/settings/users', { method: 'POST', body: JSON.stringify(data) }),
    updateUser:       (id: string, data: any) => req<any>(`/settings/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    suppliers:        ()                       => req<any[]>('/settings/suppliers'),
    createSupplier:   (data: any)              => req<any>('/settings/suppliers', { method: 'POST', body: JSON.stringify(data) }),
    updateSupplier:   (id: string, data: any)  => req<any>(`/settings/suppliers/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    deleteSupplier:   (id: string)             => req<any>(`/settings/suppliers/${id}`, { method: 'DELETE' }),
  },
}

export async function uploadImage(file: File): Promise<string> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('cap_token') : null
  const form  = new FormData()
  form.append('file', file)
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'}/upload/image`, {
    method:  'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body:    form,
  })
  if (!res.ok) throw new Error('Error al subir imagen')
  const data = await res.json()
  return data.url
}

export const ordersApi = {
  list:         (channel?: string, status?: string) =>
    req<any[]>(`/orders${channel ? `?channel=${channel}` : ''}${status ? `&status=${status}` : ''}`),
  get:          (id: string)        => req<any>(`/orders/${id}`),
  create:       (data: any)         => req<any>('/orders', { method: 'POST', body: JSON.stringify(data) }),
  assignAssets: (id: string, assetIds: string[]) =>
    req<any>(`/orders/${id}/assets`, { method: 'POST', body: JSON.stringify({ assetIds }) }),
  updateStatus: (id: string, status: string) =>
    req<any>(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  partyOrders:  (partyId: string)   => req<any[]>(`/orders/party/${partyId}`),
}

export const receptionApi = {
  list:     ()                  => req<any[]>('/reception'),
  get:      (id: string)        => req<any>(`/reception/${id}`),
  create:   (data: any)         => req<any>('/reception', { method: 'POST', body: JSON.stringify(data) }),
  start:    (id: string)        => req<any>(`/reception/${id}/start`, { method: 'PATCH' }),
  scan:     (id: string, data: any) => req<any>(`/reception/${id}/scan`, { method: 'POST', body: JSON.stringify(data) }),
  complete: (id: string)        => req<any>(`/reception/${id}/complete`, { method: 'PATCH' }),
  cancel:   (id: string)        => req<any>(`/reception/${id}/cancel`, { method: 'PATCH' }),
}

export const dashboardApi = {
  metrics: () => req<any>('/dashboard/metrics'),
  alerts:  () => req<any>('/dashboard/alerts'),
}
