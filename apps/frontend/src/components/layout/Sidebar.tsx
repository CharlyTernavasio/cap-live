'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher'
import { AlertsBell } from '@/components/ui/AlertsBell'
import { useState, useEffect } from 'react'
import { getStoredUser, clearSession, AuthUser, canAccess } from '@/lib/auth'
import { useTranslations } from 'next-intl'

interface SidebarProps {
  onClose?: () => void
}

const roleColor: Record<string, string> = {
  SUPER_ADMIN: 'text-yellow-300',
  ADMIN:       'text-violet-300',
  OPERATOR:    'text-emerald-300',
  VIEWER:      'text-blue-300',
  EXPERIENCE:  'text-pink-300',
}

export function Sidebar({ onClose }: SidebarProps) {
  const pathname = usePathname()
  const router   = useRouter()
  const t        = useTranslations('nav')
  const [locale, setLocale] = useState('es')
  const [user, setUser]     = useState<AuthUser | null>(null)

  useEffect(() => {
    const match = document.cookie.match(/locale=([^;]+)/)
    setLocale(match?.[1] ?? 'es')
    setUser(getStoredUser())
  }, [])

  function logout() {
    clearSession()
    router.push('/login')
  }

  const allNav = [
    { href: '/',           label: t('dashboard'),  icon: '⬡', permission: 'reports'    },
    { href: '/products',   label: t('products'),   icon: '◈', permission: 'reports'    },
    { href: '/assets',     label: t('assets'),     icon: '◉', permission: 'reports'    },
    { href: '/inventory',  label: t('inventory'),  icon: '⊞', permission: 'inventory'  },
    { href: '/scanner',    label: t('scanner'),    icon: '⊕', permission: 'inventory'  },
    { href: '/stock',      label: t('stock'),      icon: '◫', permission: 'inventory'  },
    { href: '/orders',     label: t('orders'),     icon: '📋', permission: 'inventory'  },
    { href: '/reception',  label: t('reception'),  icon: '↓',  permission: 'inventory'  },
    { href: '/parties',    label: t('parties'),    icon: '👤', permission: 'inventory'  },
    { href: '/engagement', label: t('engagement'), icon: '◎', permission: 'engagement' },
    { href: '/campaigns',  label: t('campaigns'),  icon: '◆', permission: 'reports'    },
    { href: '/settings',   label: t('settings'),   icon: '⚙', permission: 'users'      },
  ]

  const nav = allNav.filter(item =>
    !user || canAccess(user.role, item.permission)
  )

  return (
    <aside className="w-56 flex flex-col h-full" style={{ backgroundColor: 'var(--color-nav)' }}>
      {/* Logo */}
      <div className="px-5 py-5 border-b border-white/10">
        <div className="text-xs font-semibold tracking-widest uppercase mb-0.5" style={{ color: 'var(--color-accent)' }}>CAP</div>
        <div className="text-sm font-medium text-white">Connected Assets</div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {nav.map(item => {
          const active = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href))
          return (
            <Link key={item.href} href={item.href}
              onClick={() => onClose?.()}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                active
                  ? 'text-white font-medium'
                  : 'text-white/60 hover:text-white hover:bg-white/10'
              }`}
              style={active ? { backgroundColor: 'var(--color-accent)' } : {}}>
              <span className="text-base">{item.icon}</span>
              {item.label}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-white/10 space-y-3">
        <div className="flex items-center justify-between">
          <LanguageSwitcher current={locale} />
          <AlertsBell />
        </div>
        {user && (
          <div className="pt-2 border-t border-white/10">
            <div className="text-xs text-white/80 font-medium truncate">{user.name}</div>
            <div className={`text-xs font-medium ${roleColor[user.role] ?? 'text-white/50'}`}>{user.role}</div>
            <button onClick={logout}
              className="mt-2 text-xs text-white/40 hover:text-white/70 transition-colors">
              Cerrar sesión →
            </button>
          </div>
        )}
        <div className="text-xs text-white/20">v0.1.0</div>
      </div>
    </aside>
  )
}
