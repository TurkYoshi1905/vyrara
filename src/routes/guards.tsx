import { Navigate, Outlet } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { useAuth } from '@/context/auth-context'
import { AUTH_ROUTES } from '@/lib/auth-flow'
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
  const { session, loading, isVerified } = useAuth()

  if (loading) return <LoadingGate />
  if (!session) return <Navigate to={AUTH_ROUTES.login} replace />
  if (!isVerified) return <Navigate to={AUTH_ROUTES.verify} replace />
  return <Outlet />
}

/** Giriş yapmış kullanıcıyı login/register sayfalarından uzağa tutar. */
export function GuestOnly() {
  const { session, loading, isVerified } = useAuth()
  if (loading) return <LoadingGate />
  if (session && isVerified) return <Navigate to={AUTH_ROUTES.app} replace />
  if (session && !isVerified) return <Navigate to={AUTH_ROUTES.verify} replace />
  return <Outlet />
}
