import { useEffect, useRef } from 'react'
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabase } from '@/lib/supabase'
import type { DeviceKind } from '@/types/profile'
import type { MemberStatus } from '@/types/workspace'

const MANUAL_STATUS_KEY = 'vyrara.manual_status'
const SESSION_KEY = 'vyrara.presence-session'
const IDLE_TIMEOUT_MS = 3 * 60 * 1000
const HIDDEN_DELAY_MS = 15 * 1000
const HEARTBEAT_MS = 30 * 1000
const SESSION_TTL_MS = 120 * 1000
let anonKeyWarned = false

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

/** Kullanıcı elle Rahatsız Etme veya Görünmez seçtiyse yerel ipucu (asıl kaynak profiles.status). */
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

function getSessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_KEY)
    if (existing) return existing
    const created =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`
    sessionStorage.setItem(SESSION_KEY, created)
    return created
  } catch {
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`
  }
}

/**
 * Oturum bazlı presence heartbeat'i.
 * Her sekme/cihaz kendi presence_sessions satırını 30 sn'de bir yeniler (TTL 120 sn).
 * Sekme kapanırsa satır silinmeye çalışılır; başarısız olsa bile süre dolunca
 * kullanıcı karşı taraf için çevrimdışı görünür — bayat "çevrimiçi" kalmaz.
 * Manuel durum (online/dnd/invisible) profiles.status'ta hesap düzeyinde tutulur;
 * bu hook profiles.status'a otomatik durum YAZMAZ.
 */
export function useAutoPresence(
  userId: string | null | undefined,
  currentStatus: MemberStatus | undefined,
  onStatusApplied?: (status: MemberStatus, device: DeviceKind) => void,
) {
  const manualRef = useRef<MemberStatus | null>(currentStatus ?? null)
  const activityRef = useRef<'online' | 'idle'>('online')
  const accessTokenRef = useRef<string | null>(null)

  useEffect(() => {
    manualRef.current = currentStatus ?? null
  }, [currentStatus])

  const statusAppliedRef = useRef(onStatusApplied)
  useEffect(() => {
    statusAppliedRef.current = onStatusApplied
  }, [onStatusApplied])

  useEffect(() => {
    if (!userId) return

    let active = true
    let inFlight = false
    let idleTimer: number | null = null
    let hiddenTimer: number | null = null
    let heartbeatTimer: number | null = null
    const sessionId = getSessionId()

    const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
      accessTokenRef.current = session?.access_token ?? null
    })
    void supabase.auth.getSession().then(({ data }) => {
      if (active) accessTokenRef.current = data.session?.access_token ?? null
    })

    async function heartbeat(): Promise<void> {
      if (!active || inFlight || navigator.onLine === false) return
      inFlight = true
      try {
        const now = Date.now()
        const { error } = await supabase.from('presence_sessions').upsert(
          {
            user_id: userId,
            session_id: sessionId,
            activity: activityRef.current,
            last_device: detectDeviceKind(),
            last_seen_at: new Date(now).toISOString(),
            expires_at: new Date(now + SESSION_TTL_MS).toISOString(),
          },
          { onConflict: 'user_id,session_id' },
        )
        if (error) {
          // Ağ hatası: bir sonraki heartbeat deneyecek; süre dolarsa karşı taraf çevrimdışı görür.
          console.error('[Vyrara] Presence heartbeat başarısız:', error.message)
        }
      } finally {
        inFlight = false
      }
    }

    function notifyLocal() {
      const manual = manualRef.current
      const display: MemberStatus =
        manual === 'dnd' || manual === 'invisible'
          ? manual
          : activityRef.current === 'idle'
            ? 'idle'
            : 'online'
      statusAppliedRef.current?.(display, detectDeviceKind())
    }

    function setActivity(next: 'online' | 'idle', flush = false) {
      const changed = activityRef.current !== next
      if (!changed && !flush) return
      activityRef.current = next
      // Aktivite değişiminde DB'ye anında yaz; yoksa karşı taraf 30 sn'ye kadar eski
      // (idle) durumu görür. Değişim yoksa yalnızca flush istendiyse heartbeat atılır.
      if (changed) notifyLocal()
      if (changed || flush) void heartbeat()
    }

    const resetIdleTimer = () => {
      if (idleTimer !== null) window.clearTimeout(idleTimer)
      idleTimer = window.setTimeout(() => setActivity('idle', true), IDLE_TIMEOUT_MS)
    }

    const markActive = () => {
      if (hiddenTimer !== null) {
        window.clearTimeout(hiddenTimer)
        hiddenTimer = null
      }
      resetIdleTimer()
      if (document.visibilityState === 'visible') setActivity('online')
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        if (hiddenTimer !== null) window.clearTimeout(hiddenTimer)
        hiddenTimer = window.setTimeout(() => setActivity('idle', true), HIDDEN_DELAY_MS)
      } else {
        markActive()
        void heartbeat()
      }
    }

    const handleOnline = () => {
      if (document.visibilityState === 'visible') setActivity('online')
      void heartbeat()
    }

    // Resize'da heartbeat yok: sürükleme onlarca DB yazması üretir; 30sn tick cihazı kapsar.

    const handlePageHide = () => {
      const token = accessTokenRef.current
      if (!token) return
      const supabaseUrl = SUPABASE_URL
      const anonKey = SUPABASE_ANON_KEY
      if (!anonKey) {
        if (!anonKeyWarned) {
          anonKeyWarned = true
          console.warn('[Vyrara] SUPABASE_ANON_KEY boş; presence pagehide isteği atlandı.')
        }
        return
      }
      try {
        void fetch(
          `${supabaseUrl}/rest/v1/presence_sessions?apikey=${encodeURIComponent(anonKey)}&user_id=eq.${encodeURIComponent(userId!)}&session_id=eq.${encodeURIComponent(sessionId)}`,
          {
            method: 'DELETE',
            keepalive: true,
            headers: {
              apikey: anonKey,
              Authorization: `Bearer ${token}`,
              Prefer: 'return=minimal',
            },
          },
        )
      } catch {
        // Kapanış anında ağ hatası yoksayılır; oturum süresi dolunca düşer.
      }
    }

    void heartbeat()
    resetIdleTimer()
    heartbeatTimer = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return
      void heartbeat()
    }, HEARTBEAT_MS)

    window.addEventListener('pointerdown', markActive, { passive: true })
    window.addEventListener('keydown', markActive, { passive: true })
    window.addEventListener('focus', markActive)
    window.addEventListener('online', handleOnline)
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
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('pagehide', handlePageHide)
      authSub.subscription.unsubscribe()
      void supabase
        .from('presence_sessions')
        .delete()
        .eq('user_id', userId)
        .eq('session_id', sessionId)
    }
  }, [userId])
}
