const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

export interface AuthUser {
  id:             string
  email:          string
  name:           string
  role:           'SUPER_ADMIN' | 'ADMIN' | 'OPERATOR' | 'VIEWER' | 'EXPERIENCE'
  organizationId: string
}

export interface AuthResponse {
  access_token: string
  user:         AuthUser
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  const res = await fetch(`${BASE}/auth/login`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ email, password }),
  })
  if (!res.ok) throw new Error('Invalid credentials')
  return res.json()
}

export async function getMe(token: string): Promise<AuthUser> {
  const res = await fetch(`${BASE}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error('Unauthorized')
  return res.json()
}

export const TOKEN_KEY = 'cap_token'
export const USER_KEY  = 'cap_user'

export function saveSession(token: string, user: AuthUser) {
  if (typeof window === 'undefined') return
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearSession() {
  if (typeof window === 'undefined') return
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(TOKEN_KEY)
}

export function getStoredUser(): AuthUser | null {
  if (typeof window === 'undefined') return null
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) return null
  try { return JSON.parse(raw) } catch { return null }
}

// Role permissions
export const ROLE_PERMISSIONS = {
  SUPER_ADMIN: ['all'],
  ADMIN:       ['products.write', 'assets.write', 'inventory', 'campaigns.write', 'engagement', 'users', 'reports'],
  OPERATOR:    ['inventory', 'engagement', 'reports'],
  VIEWER:      ['reports'],
  EXPERIENCE:  ['engagement'],
}

export function canAccess(role: string, permission: string): boolean {
  const perms = ROLE_PERMISSIONS[role as keyof typeof ROLE_PERMISSIONS] ?? []
  return perms.includes('all') || perms.includes(permission)
}
