'use client'
import { useState, useEffect } from 'react'
import { getToken, getStoredUser, clearSession, AuthUser } from '@/lib/auth'
import { useRouter } from 'next/navigation'

export function useAuth() {
  const [user, setUser]       = useState<AuthUser | null>(null)
  const [token, setToken]     = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const t = getToken()
    const u = getStoredUser()
    if (t && u) {
      setToken(t)
      setUser(u)
    }
    setLoading(false)
  }, [])

  function logout() {
    clearSession()
    setUser(null)
    setToken(null)
    router.push('/login')
  }

  return { user, token, loading, logout, isAuthenticated: !!user }
}
