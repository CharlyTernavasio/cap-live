'use client'
import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { getToken, getStoredUser } from '@/lib/auth'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [checked, setChecked] = useState(false)
  const router   = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    const token = getToken()
    const user  = getStoredUser()
    if (!token || !user) {
      if (pathname !== '/login') router.push('/login')
    } else {
      if (pathname === '/login') router.push('/')
    }
    setChecked(true)
  }, [pathname])

  if (!checked) return (
    <div className="min-h-screen bg-[#EDF2FA] flex items-center justify-center">
      <div className="text-[#A0A0A8] text-sm">Loading...</div>
    </div>
  )

  return <>{children}</>
}
