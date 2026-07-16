'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { login, saveSession } from '@/lib/auth'
import { dashboardApi } from '@/lib/api'

const DEMO_USERS = [
  { email: 'admin@cap.demo',      role: 'ADMIN',      color: '#7B5BF2' },
  { email: 'operator@cap.demo',   role: 'OPERATOR',   color: '#059669' },
  { email: 'viewer@cap.demo',     role: 'VIEWER',     color: '#2563EB' },
  { email: 'experience@cap.demo', role: 'EXPERIENCE', color: '#DB2777' },
]

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState<string | null>(null)

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const res = await login(email, password)
      saveSession(res.access_token, res.user)
      try {
        const alerts = await dashboardApi.alerts()
        if (alerts.totalAlerts > 0) {
          sessionStorage.setItem('pending_alerts', String(alerts.totalAlerts))
        }
      } catch {}
      router.push('/')
    } catch {
      setError('Email o contraseña incorrectos')
    }
    setLoading(false)
  }

  function quickLogin(userEmail: string) {
    setEmail(userEmail)
    setPassword('cap2026!')
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4"
      style={{ backgroundColor: 'var(--color-bg)' }}>
      <div className="w-full max-w-md">

        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-4"
            style={{ backgroundColor: 'var(--color-nav)' }}>
            <span className="text-xl font-bold" style={{ color: 'var(--color-accent)' }}>C</span>
          </div>
          <h1 className="text-2xl font-semibold" style={{ color: 'var(--color-title)' }}>
            Connected Assets Platform
          </h1>
          <p className="text-sm mt-2" style={{ color: 'var(--color-muted)' }}>
            Ingresá con tus credenciales
          </p>
        </div>

        {/* Card */}
        <div className="rounded-2xl shadow-sm p-8 border"
          style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)' }}>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-body)' }}>Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="admin@cap.demo" required
                className="w-full rounded-lg px-4 py-2.5 text-sm border focus:outline-none focus:ring-2 focus:ring-violet-300"
                style={{ backgroundColor: 'var(--color-input)', borderColor: 'var(--color-border)', color: 'var(--color-title)' }} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-body)' }}>Contraseña</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                placeholder="••••••••" required
                className="w-full rounded-lg px-4 py-2.5 text-sm border focus:outline-none focus:ring-2 focus:ring-violet-300"
                style={{ backgroundColor: 'var(--color-input)', borderColor: 'var(--color-border)', color: 'var(--color-title)' }} />
            </div>

            {error && (
              <div className="rounded-lg px-4 py-3 text-sm"
                style={{ backgroundColor: '#FEF2F2', color: '#991B1B', border: '1px solid #FCA5A5' }}>
                {error}
              </div>
            )}

            <button type="submit" disabled={loading}
              className="w-full py-2.5 rounded-lg text-sm font-medium text-white transition-colors disabled:opacity-50 mt-2"
              style={{ backgroundColor: 'var(--color-accent)' }}>
              {loading ? 'Ingresando...' : 'Ingresar'}
            </button>
          </form>

          {/* Demo users */}
          <div className="mt-6 pt-6 border-t" style={{ borderColor: 'var(--color-border)' }}>
            <div className="text-xs mb-3" style={{ color: 'var(--color-muted)' }}>
              Acceso rápido demo — password: cap2026!
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_USERS.map(u => (
                <button key={u.email} onClick={() => quickLogin(u.email)}
                  className="text-left rounded-lg px-3 py-2 transition-colors border hover:border-violet-300"
                  style={{ backgroundColor: 'var(--color-input)', borderColor: 'var(--color-border)' }}>
                  <div className="text-xs font-medium" style={{ color: u.color }}>{u.role}</div>
                  <div className="text-xs truncate" style={{ color: 'var(--color-muted)' }}>{u.email}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
