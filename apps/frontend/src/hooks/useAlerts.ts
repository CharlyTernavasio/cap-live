'use client'
import { useState, useEffect, useCallback } from 'react'
import { dashboardApi } from '@/lib/api'

export interface Alerts {
  lowStock:          any[]
  recentDamaged:     any[]
  stalledReceptions: any[]
  stalledOrders:     any[]
  totalAlerts:       number
}

export function useAlerts() {
  const [alerts, setAlerts]   = useState<Alerts | null>(null)
  const [loading, setLoading] = useState(true)

  const loadAlerts = useCallback(() => {
    dashboardApi.alerts()
      .then(a => { setAlerts(a); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  useEffect(() => {
    loadAlerts()
    // Refresh cada 5 minutos
    const interval = setInterval(loadAlerts, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [])

  return { alerts, loading, refresh: loadAlerts }
}
