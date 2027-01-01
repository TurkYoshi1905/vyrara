import { useCallback, useEffect, useRef, useState } from 'react'
import { translateCurrent } from '@/lib/preferences'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'

interface TypingUser {
  userId: string
  displayName: string
  expiresAt: number
}

const EXPIRE_MS = 3200
const THROTTLE_MS = 1400

/**
 * Supabase Realtime broadcast üzerinden veritabanına yazma yükü bindirmeden
 * canlı "yazıyor..." durumunu yönetir.
 */
export function useTypingIndicator(
  roomKey: string | null,
  userId: string | null | undefined,
  displayName: string | null | undefined,
) {
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([])
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null)
  const lastBroadcastRef = useRef(0)

  useEffect(() => {
    setTypingUsers([])
    if (!roomKey || !userId || !isSupabaseConfigured) return

    let disposed = false
    let retried = false
    let retryTimer: number | null = null
    let seq = 0

    const setup = () => {
      seq += 1
      const ch = supabase
        .channel(`typing:${roomKey}:${seq}`, {
          config: { broadcast: { self: false } },
        })
        .on('broadcast', { event: 'typing' }, ({ payload }) => {
          const data = payload as { userId?: string; displayName?: string; active?: boolean } | null
          if (!data?.userId || data.userId === userId) return
          if (data.active === false) {
            setTypingUsers((prev) => prev.filter((item) => item.userId !== data.userId))
            return
          }
          const name = data.displayName?.trim() || translateCurrent('common.someMember')
          const expiresAt = Date.now() + EXPIRE_MS
          setTypingUsers((prev) => {
            const rest = prev.filter((item) => item.userId !== data.userId)
            return [...rest, { userId: data.userId!, displayName: name, expiresAt }]
          })
        })
        .subscribe((status) => {
          if (
            (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') &&
            !disposed &&
            !retried
          ) {
            retried = true
            retryTimer = window.setTimeout(() => {
              if (disposed) return
              void supabase.removeChannel(ch).then(() => {
                if (!disposed) setup()
              })
            }, 2000)
          }
        })
      channelRef.current = ch
      return ch
    }

    setup()

    const cleanupTimer = window.setInterval(() => {
      const now = Date.now()
      setTypingUsers((prev) => {
        const next = prev.filter((item) => item.expiresAt > now)
        return next.length === prev.length ? prev : next
      })
    }, 900)

    return () => {
      disposed = true
      if (retryTimer !== null) window.clearTimeout(retryTimer)
      window.clearInterval(cleanupTimer)
      const ch = channelRef.current
      channelRef.current = null
      if (ch) void supabase.removeChannel(ch)
    }
  }, [roomKey, userId])

  const notifyTyping = useCallback(() => {
    if (!channelRef.current || !userId || !displayName) return
    const now = Date.now()
    if (now - lastBroadcastRef.current < THROTTLE_MS) return
    lastBroadcastRef.current = now
    void channelRef.current.send({
      type: 'broadcast',
      event: 'typing',
      payload: { userId, displayName, active: true },
    })
  }, [userId, displayName])

  const stopTyping = useCallback(() => {
    if (!channelRef.current || !userId) return
    lastBroadcastRef.current = 0
    void channelRef.current.send({
      type: 'broadcast',
      event: 'typing',
      payload: { userId, active: false },
    })
  }, [userId])

  return {
    typingNames: typingUsers.map((u) => u.displayName),
    notifyTyping,
    stopTyping,
  }
}
