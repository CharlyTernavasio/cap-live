'use client'
import { useState } from 'react'
import { usePathname } from 'next/navigation'
import { Sidebar } from './Sidebar'

const NO_SIDEBAR = ['/login']

interface Props {
  children: React.ReactNode
}

export function ClientShell({ children }: Props) {
  const pathname    = usePathname()
  const hideSidebar = NO_SIDEBAR.includes(pathname)
  const [mobileOpen, setMobileOpen] = useState(false)

  if (hideSidebar) return <>{children}</>

  return (
    <div className="flex h-screen overflow-hidden" style={{ backgroundColor: 'var(--color-bg)' }}>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/40 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar */}
      <div className={`
        fixed inset-y-0 left-0 z-50 transition-transform duration-200
        lg:relative lg:translate-x-0 lg:z-auto
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <Sidebar onClose={() => setMobileOpen(false)} />
      </div>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile header */}
        <div className="lg:hidden flex items-center gap-3 px-4 py-3 border-b bg-white flex-shrink-0"
          style={{ borderColor: 'var(--color-border)' }}>
          <button onClick={() => setMobileOpen(true)}
            className="w-8 h-8 flex items-center justify-center rounded-lg transition-colors"
            style={{ color: 'var(--color-nav)' }}>
            ☰
          </button>
          <div className="text-xs font-semibold tracking-widest uppercase" style={{ color: 'var(--color-accent)' }}>CAP</div>
          <div className="text-sm font-medium" style={{ color: 'var(--color-title)' }}>Connected Assets</div>
        </div>

        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
