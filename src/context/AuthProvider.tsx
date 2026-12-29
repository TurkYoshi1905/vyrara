import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { rememberAccount } from '@/lib/account-switcher'
import { AUTH_ROUTES, emailRedirectUrl } from '@/lib/auth-flow'
import { acceptPlatformRules, consumePendingRulesAccepted } from '@/lib/rules'
import { translateCurrent } from '@/lib/preferences'
import {
  getClientDeviceId,
  isCurrentDeviceRevoked,
  registerCurrentDevice,
  sessionIdFromJwt,
  touchCurrentDeviceSeen,
} from '@/lib/devices'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { AuthContext } from '@/context/auth-context'
import type { AuthContextValue, SignUpInput } from '@/context/auth-context'
import type { Profile } from '@/types/profile'

const PROFILE_COLUMNS =
  'id, username, display_name, avatar_url, banner_url, bio, status, tester_approved, rules_accepted_at, rules_version, created_at, platform_role, banned_at, ban_until, ban_reason, ban_category, ban_subcategory, banned_by'
const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  const readProfile = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select(PROFILE_COLUMNS)
      .eq('id', userId)
      .maybeSingle()

    if (error) {
      console.error('[Vyrara] Profil okunamadı:', error.message)
      setProfile(null)
      return
    }
    setProfile((data as Profile | null) ?? null)
  }, [])

  // F5 / arka plan sekmesi sıçramasını önler: loading yalnızca oturum VE profil
  // çözülünce kapanır. Aynı kullanıcı id'siyle tekrar gelen çağrı profili yeniden
  // okumaz; devam eden ilk okumayı bekler, sonra yalnızca loading'i kapatır.
  const hydrationRef = useRef(0)
  const lastHydratedIdRef = useRef<string | null>(null)
  const hydrationPendingRef = useRef<Promise<void> | null>(null)

  const hydrate = useCallback(
    async (current: Session | null) => {
      const id = ++hydrationRef.current
      const userId = current?.user.id ?? null

      // Aynı oturum: ek setSession/readProfile yok. İlk okuma hâlâ uçuştaysa
      // onu bekleriz; aksi halde /waiting sıçramasına yol açacak erken kapanma olur.
      if (userId === lastHydratedIdRef.current && hydrationPendingRef.current) {
        await hydrationPendingRef.current
        if (id === hydrationRef.current) setLoading(false)
        return
      }

      lastHydratedIdRef.current = userId
      setSession(current)

      const pending = (async () => {
        if (current?.user) await readProfile(current.user.id)
        else setProfile(null)
      })()
      hydrationPendingRef.current = pending

      await pending
      if (id === hydrationRef.current) setLoading(false)
    },
    [readProfile],
  )

  useEffect(() => {
    let active = true

    if (!isSupabaseConfigured) {
      setLoading(false)
      return
    }

    void supabase.auth.getSession().then(({ data }) => {
      if (active) void hydrate(data.session)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, current) => {
      if (!active) return

      // Token yenilemesi/kullanıcı güncellemesi loading'i yeniden açmaz;
      // aksi halde her F5'te /waiting görünüp /app'e sıçranır.
      if (event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        setSession(current)
        if (current?.user) void readProfile(current.user.id)
        return
      }

      setLoading(true)
      void hydrate(current)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [hydrate, readProfile])

  // Cihaz kaydı: access-token session_id başına bir kez (TOKEN_REFRESHED'da tekrar yok).
  const lastRegisteredSessionRef = useRef<string | null>(null)
  const lastTouchRef = useRef(0)
  const deviceSignOutRef = useRef(false)

  const forceDeviceSignOut = useCallback(async () => {
    if (deviceSignOutRef.current) return
    deviceSignOutRef.current = true
    try {
      await supabase.auth.signOut()
    } catch (cause) {
      console.warn('[Vyrara] İptal edilen cihaz çıkışı başarısız:', cause)
    } finally {
      setProfile(null)
    }
  }, [])

  useEffect(() => {
    if (!session?.user || !isSupabaseConfigured) {
      if (!session) lastRegisteredSessionRef.current = null
      return
    }
    const dedupeKey = sessionIdFromJwt(session.access_token) ?? session.user.id
    if (lastRegisteredSessionRef.current === dedupeKey) return
    deviceSignOutRef.current = false
    lastRegisteredSessionRef.current = dedupeKey
    void registerCurrentDevice(session).catch((cause) => {
      console.warn('[Vyrara] Cihaz kaydı başarısız:', cause)
    })
  }, [session])

  // Profil değişiklikleri (onay, durum, bio, avatar) Realtime ile gelir; polling yok.
  useEffect(() => {
    const userId = session?.user.id
    if (!userId || !isSupabaseConfigured) return

    const channel = supabase
      .channel(`vyrara-profile:${userId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${userId}` },
        () => {
          void readProfile(userId)
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [session?.user.id, readProfile])

  // Sekme geri gelince profili yeniden oku: kaçırılan canlı ban/token yenilemesi
  // bu sayede gecikmeden işlenir (polling değil, odak temelli tek kontrol).
  // Aynı odak anında cihazın iptal edilip edilmediğini de kontrol eder ve
  // son görülmeyi en fazla 60 saniyede bir tazeler.
  useEffect(() => {
    const userId = session?.user.id
    if (!userId || !isSupabaseConfigured) return
    function handleVisible() {
      if (document.visibilityState !== 'visible') return
      void readProfile(userId!)
      void (async () => {
        try {
          if (await isCurrentDeviceRevoked(userId!)) {
            await forceDeviceSignOut()
            return
          }
        } catch (cause) {
          console.warn('[Vyrara] Cihaz iptal kontrolü başarısız:', cause)
        }
        const now = Date.now()
        if (now - lastTouchRef.current >= 60_000) {
          lastTouchRef.current = now
          void touchCurrentDeviceSeen()
        }
      })()
    }
    document.addEventListener('visibilitychange', handleVisible)
    window.addEventListener('focus', handleVisible)
    return () => {
      document.removeEventListener('visibilitychange', handleVisible)
      window.removeEventListener('focus', handleVisible)
    }
  }, [session?.user.id, readProfile, forceDeviceSignOut])

  // Bu cihaz başka yerde iptal edilirse anında çıkış. user_devices realtime
  // publication'a eklenene dek olay gelmeyebilir; odak kontrolü üsttekini kapatır.
  useEffect(() => {
    const userId = session?.user.id
    if (!userId || !isSupabaseConfigured) return
    const myDeviceId = getClientDeviceId()
    const channel = supabase
      .channel(`vyrara-device:${userId}:${myDeviceId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'user_devices',
          filter: `user_id=eq.${userId},client_device_id=eq.${myDeviceId}`,
        },
        (payload) => {
          const row = payload.new as { client_device_id?: string; revoked_at?: string | null }
          if (row.client_device_id === myDeviceId && row.revoked_at) {
            void forceDeviceSignOut()
          }
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [session?.user.id, forceDeviceSignOut])

  useEffect(() => {
    if (session?.user && profile && session.user.id === profile.id) {
      rememberAccount(session, profile)
      if (!profile.rules_accepted_at && consumePendingRulesAccepted(session.user.email)) {
        void acceptPlatformRules(session.user.id).then(() => readProfile(session.user.id))
      }
    }
  }, [session, profile, readProfile])

  // Token yenilemesinde session nesnesi değişse de callback sabit kalır;
  // yalnızca kullanıcı id'si değiştiğinde yeniden üretilir.
  const refreshProfile = useCallback(async () => {
    const userId = session?.user.id
    if (userId) await readProfile(userId)
  }, [session?.user.id, readProfile])

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    if (error) throw error
  }, [])

  const signUp = useCallback(
    async ({ displayName, username, email, password }: SignUpInput) => {
      const handle = username.trim().toLowerCase().replace(/^@/, '')

      if (!/^[\p{L}\p{N} _-]{2,40}$/u.test(displayName.trim())) {
        throw new Error(translateCurrent('libErrors.displayNameLength'))
      }
      if (!USERNAME_PATTERN.test(handle)) {
        throw new Error(translateCurrent('libErrors.usernameInvalid'))
      }
      if (password.length < 8) {
        throw new Error(translateCurrent('libErrors.passwordMin'))
      }

      // Profiller herkese açık okunur; asıl güvence DB'deki unique constraint.
      const { data: existing, error: lookupError } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', handle)
        .maybeSingle()
      if (!lookupError && existing) {
        throw new Error(translateCurrent('libErrors.usernameTakenLong'))
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            display_name: displayName.trim(),
            username: handle,
          },
          emailRedirectTo: emailRedirectUrl(AUTH_ROUTES.callback),
        },
      })
      if (error) throw error

      // Doğrulama açıksa oturum gelmez; kullanıcı /verify-email ekranına gider.
      // Kapalıysa profili tetikleyici oluşturur ve doğrudan uygulamaya geçilir.
      if (data.session?.user) await readProfile(data.session.user.id)
      return { emailConfirmationRequired: !data.session }
    },
    [readProfile],
  )

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    setProfile(null)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      loading,
      isVerified: session?.user?.email_confirmed_at != null,
      configured: isSupabaseConfigured,
      signIn,
      signUp,
      signOut,
      refreshProfile,
    }),
    [session, profile, loading, signIn, signUp, signOut, refreshProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
