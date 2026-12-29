import { useEffect } from 'react'
import { Navigate, Outlet, useNavigate } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { useAuth } from '@/context/auth-context'
import { AUTH_ROUTES } from '@/lib/auth-flow'
import { isBanActive, saveBanSnapshot } from '@/lib/moderation'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { useI18n } from '@/hooks/useI18n'

function LoadingGate() {
  const { t } = useI18n()
  return (
    <div className="boot-screen">
      <div className="boot-screen__mark">
        <BrandMark size={72} />
      </div>
      <p className="boot-screen__text">
        {t('boot.connecting')}<span className="dots">...</span>
      </p>
    </div>
  )
}

/** Giriş yapmış ve e-postasını doğrulamış kullanıcı gerektirir. */
export function RequireVerified() {
  const { session, loading, isVerified, profile, signOut } = useAuth()
  const navigate = useNavigate()
  const banned = isBanActive(profile)
  const userId = session?.user?.id ?? null

  // Canlı ban: oturum açıkken ban gelirse hesabı düşürüp ana sayfaya al.
  useEffect(() => {
    if (!userId || !isSupabaseConfigured) return
    const channel = supabase
      .channel(`vyrara-ban-guard:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${userId}`,
        },
        (payload) => {
          const row = payload.new as {
            banned_at?: string | null
            ban_until?: string | null
            ban_reason?: string | null
            ban_category?: string | null
            ban_subcategory?: string | null
          }
          if (isBanActive(row)) {
            saveBanSnapshot(row)
            void signOut().then(() => navigate(AUTH_ROUTES.banned, { replace: true }))
          }
        },
      )
      .subscribe()
    return () => {
      void supabase.removeChannel(channel)
    }
  }, [userId, navigate, signOut])

  if (loading) return <LoadingGate />
  if (!session) return <Navigate to={AUTH_ROUTES.login} replace />
  if (!isVerified) return <Navigate to={AUTH_ROUTES.verify} replace />
  if (banned) return <Navigate to={AUTH_ROUTES.banned} replace />
  return <Outlet />
}

/** Giriş yapmış kullanıcıyı login/register sayfalarından uzağa tutar. */
export function GuestOnly() {
  const { session, loading, isVerified, profile } = useAuth()
  if (loading) return <LoadingGate />
  if (session && isVerified && isBanActive(profile)) {
    return <Navigate to={AUTH_ROUTES.banned} replace />
  }
  if (session && isVerified) return <Navigate to={AUTH_ROUTES.app} replace />
  if (session && !isVerified) return <Navigate to={AUTH_ROUTES.verify} replace />
  return <Outlet />
}
