'use client'
import { useEffect, useRef, useState, useCallback } from 'react'
import { io, Socket } from 'socket.io-client'
import { getToken } from '@/lib/auth'

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3001'

export interface ScanRead {
  readEventId:     string
  technology:      string
  identifierValue: string
  identifierType:  string
  assetId?:        string
  resolved:        boolean
  signalStrength?: number
  locationId?:     string
  readAt:          string
}

export interface ScannerOptions {
  sessionId:   string
  locationId?: string
  intervalMs?: number
  tags?:       any[]
  singlePass?: boolean
}

export function useScanner() {
  const socketRef                             = useRef<Socket | null>(null)
  const [connected, setConnected]             = useState(false)
  const [scanning, setScanning]               = useState(false)
  const [reads, setReads]                     = useState<ScanRead[]>([])
  const [inventoryUpdate, setInventoryUpdate] = useState<any>(null)

  useEffect(() => {
    const socket = io(`${WS_URL}/live-scan`, {
      transports: ['websocket'],
      auth: { token: getToken() },
    })

    socket.on('connect',    () => setConnected(true))
    socket.on('disconnect', () => { setConnected(false); setScanning(false) })

    socket.on('read_event', (data: any) => {
      setReads(prev => [data.payload, ...prev].slice(0, 200))
    })

    socket.on('inventory_update', (data: any) => {
      setInventoryUpdate(data.payload)
    })

    socket.on('scan_started',  () => setScanning(true))
    socket.on('scan_stopped',  () => setScanning(false))
    socket.on('scan_complete', () => setScanning(false))

    socketRef.current = socket
    return () => { socket.disconnect() }
  }, [])

  const startScan = useCallback((options: ScannerOptions) => {
    socketRef.current?.emit('start_scan', options)
  }, [])

  const stopScan = useCallback(() => {
    socketRef.current?.emit('stop_scan')
  }, [])

  const manualRead = useCallback((data: {
    identifierValue: string
    technology:      string
    identifierType:  string
    locationId?:     string
  }) => {
    socketRef.current?.emit('manual_read', data)
  }, [])

  const clearReads = useCallback(() => setReads([]), [])

  return { connected, scanning, reads, inventoryUpdate, startScan, stopScan, manualRead, clearReads }
}
