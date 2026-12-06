import { useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import type { DeviceKind } from '@/types/profile'
import type { MemberStatus } from '@/types/workspace'

const MANUAL_STATUS_KEY = 'vyrara.manual_status'
const IDLE_TIMEOUT_MS = 3 * 60 * 1000
const HIDDEN_DELAY_MS = 15 * 1000
const HEARTBEAT_MS = 45 * 1000

/** Kullanıcının mevcut cihaz türünü (mobil / masaüstü) güvenilir biçimde tespit eder. */
export function detectDeviceKind(): DeviceKind {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return 'desktop'
  const ua = navigator.userAgent || ''
  const isMobileUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(
    ua,
  )
  const isCoarsePointer =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches
  const isNarrow = window.innerWidth <= 820
  return isMobileUa || (isCoarsePointer && isNarrow) ? 'mobile' : 'desktop'
}

/** Kullanıcı elle Rahatsız Etme veya Görünmez seçtiyse otomatik durum bunu ezmez. */
export function setManualStatusPreference(status: MemberStatus): void {
  try {
    if (status === 'dnd' || status === 'invisible') {
      localStorage.setItem(MANUAL_STATUS_KEY, status)
    } else {
      localStorage.removeItem(MANUAL_STATUS_KEY)
    }
  } catch {
    // Depolama kapalıysa yoksayılır.
  }
}

function getManualLock(): MemberStatus | null {
  try {
    const val = localStorage.getItem(MANUAL_STATUS_KEY)
    if (val === 'dnd' || val === 'invisible') return val
  } catch {
    // yoksay
  }
  return null
}

/**
 * Cihaz türünü (desktop/mobile) algılar; aktifken 'online', arka planda veya hareketsizken 'idle',
 * ağ kesilirse/sekme kapanırsa 'invisible' olarak durumu ve heartbeat zamanını günceller.
 */
export function useAutoPresence(
  userId: string | null | undefined,
  currentStatus: MemberStatus | undefined,
  onStatusApplied?: (status: MemberStatus, device: DeviceKind) => void,
) {
  const lastSentRef = useRef<MemberStatus | null>(currentStatus ?? null)
  const lastDeviceRef = useRef<DeviceKind | null>(null)
  const accessTokenRef = useRef<string | null>(null)

  useEffect(() => {
    lastSentRef.current = currentStatus ?? null
  }, [currentStatus])

  useEffect(() => {
    if (!userId) return

    let active = true
    let idleTimer: number | null = null
    let hiddenTimer: number | null = null
    let heartbeatTimer: number | null = null

    void supabase.auth.getSession().then(({ data }) => {
      if (active) accessTokenRef.current = data.session?.access_token ?? null
    })

    const applyStatus = async (next: MemberStatus, force = false) => {
      if (!active) return
      const device = detectDeviceKind()
      const locked = getManualLock()
      const targetStatus = locked ?? next

      if (!force && lastSentRef.current === targetStatus && lastDeviceRef.current === device) {
        return
      }
      lastSentRef.current = targetStatus
      lastDeviceRef.current = device
      onStatusApplied?.(targetStatus, device)

      await supabase
        .from('profiles')
        .update({
          status: targetStatus,
          last_device: device,
          last_seen_at: new Date().toISOString(),
        })
        .eq('id', userId)
    }

    const resetIdleTimer = () => {
      if (idleTimer !== null) window.clearTimeout(idleTimer)
      idleTimer = window.setTimeout(() => {
        void applyStatus('idle')
      }, IDLE_TIMEOUT_MS)
    }

    const markActive = () => {
      if (hiddenTimer !== null) {
        window.clearTimeout(hiddenTimer)
        hiddenTimer = null
      }
      resetIdleTimer()
      if (document.visibilityState === 'visible' && navigator.onLine !== false) {
        void applyStatus('online')
      }
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        if (hiddenTimer !== null) window.clearTimeout(hiddenTimer)
        hiddenTimer = window.setTimeout(() => {
          void applyStatus('idle')
        }, HIDDEN_DELAY_MS)
      } else {
        markActive()
      }
    }

    const handleOffline = () => {
      void applyStatus('invisible')
    }

    const handleOnline = () => {
      markActive()
    }

    const handleResize = () => {
      const device = detectDeviceKind()
      if (device !== lastDeviceRef.current) {
        void applyStatus(lastSentRef.current ?? 'online', true)
      }
    }

    const handlePageHide = () => {
      if (getManualLock()) return
      const token = accessTokenRef.current
      if (!token) return
      const supabaseUrl =
        import.meta.env.VITE_SUPABASE_URL || 'https://ygwhifbmkdrautvvdqvg.supabase.co'
      const anonKey =
        import.meta.env.VITE_SUPABASE_ANON_KEY ||
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlnd2hpZmJta2RyYXV0dnZkcXZnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4NTY4OTksImV4cCI6MjExMTQzMjg5OX0.6KJlBqy18XGZndW7v8d9eaQZHuAVnBWiachaY1BFmUc'

      try {
        void fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`, {
          method: 'PATCH',
          keepalive: true,
          headers: {
            'Content-Type': 'application/json',
            apikey: anonKey,
            Authorization: `Bearer ${token}`,
            Prefer: 'return=minimal',
          },
          body: JSON.stringify({
            status: 'invisible',
            last_device: detectDeviceKind(),
            last_seen_at: new Date().toISOString(),
          }),
        })
      } catch {
        // Kapanış anında ağ hatası yoksayılır.
      }
    }

    void applyStatus('online', true)
    resetIdleTimer()

    heartbeatTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && navigator.onLine !== false) {
        void applyStatus(lastSentRef.current ?? 'online', true)
      }
    }, HEARTBEAT_MS)

    window.addEventListener('pointerdown', markActive, { passive: true })
    window.addEventListener('keydown', markActive, { passive: true })
    window.addEventListener('focus', markActive)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    window.addEventListener('resize', handleResize, { passive: true })
    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('pagehide', handlePageHide)

    return () => {
      active = false
      if (idleTimer !== null) window.clearTimeout(idleTimer)
      if (hiddenTimer !== null) window.clearTimeout(hiddenTimer)
      if (heartbeatTimer !== null) window.clearInterval(heartbeatTimer)
      window.removeEventListener('pointerdown', markActive)
      window.removeEventListener('keydown', markActive)
      window.removeEventListener('focus', markActive)
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('resize', handleResize)
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('pagehide', handlePageHide)
    }
  }, [userId, onStatusApplied])
}
