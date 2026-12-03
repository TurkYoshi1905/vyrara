import { useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import type { MemberStatus } from '@/types/workspace'

const MANUAL_STATUS_KEY = 'vyrara.manual_status'
const IDLE_TIMEOUT_MS = 3 * 60 * 1000
const HIDDEN_DELAY_MS = 15 * 1000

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
 * Kullanıcı aktifse 'online', sekme arka plandaysa veya hareketsizse 'idle',
 * sekme kapanıyorsa 'invisible' olarak durumu otomatik günceller.
 */
export function useAutoPresence(
  userId: string | null | undefined,
  currentStatus: MemberStatus | undefined,
  onStatusApplied?: (status: MemberStatus) => void,
) {
  const lastSentRef = useRef<MemberStatus | null>(currentStatus ?? null)
  const accessTokenRef = useRef<string | null>(null)

  useEffect(() => {
    lastSentRef.current = currentStatus ?? null
  }, [currentStatus])

  useEffect(() => {
    if (!userId) return

    let active = true
    let idleTimer: number | null = null
    let hiddenTimer: number | null = null

    void supabase.auth.getSession().then(({ data }) => {
      if (active) accessTokenRef.current = data.session?.access_token ?? null
    })

    const applyStatus = async (next: MemberStatus) => {
      if (!active) return
      if (getManualLock()) return
      if (lastSentRef.current === next) return
      lastSentRef.current = next
      onStatusApplied?.(next)
      await supabase.from('profiles').update({ status: next }).eq('id', userId)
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
      if (document.visibilityState === 'visible') {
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
          body: JSON.stringify({ status: 'invisible' }),
        })
      } catch {
        // Kapanış anında ağ hatası yoksayılır.
      }
    }

    markActive()
    window.addEventListener('pointerdown', markActive, { passive: true })
    window.addEventListener('keydown', markActive, { passive: true })
    window.addEventListener('focus', markActive)
    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('pagehide', handlePageHide)

    return () => {
      active = false
      if (idleTimer !== null) window.clearTimeout(idleTimer)
      if (hiddenTimer !== null) window.clearTimeout(hiddenTimer)
      window.removeEventListener('pointerdown', markActive)
      window.removeEventListener('keydown', markActive)
      window.removeEventListener('focus', markActive)
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('pagehide', handlePageHide)
    }
  }, [userId, onStatusApplied])
}
