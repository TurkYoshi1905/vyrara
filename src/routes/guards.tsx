import { Navigate, Outlet } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { useAuth } from '@/context/auth-context'

function LoadingGate() {
  return (
    <div className="boot-screen">
      <div className="boot-screen__mark">
        <BrandMark size={72} />
      </div>
      <p className="boot-screen__text">
        Vyrara bağlanıyor<span className="dots">...</span>
      </p>
    </div>
  )
}

/** Sadece giriş yapmış olmayı ister (onay bekleyenler /waiting içinde kalabilir). */
export function RequireSession() {
  const { session, loading } = useAuth()
  if (loading) return <LoadingGate />
  if (!session) return <Navigate to="/login" replace />
  return <Outlet />
}

/** Giriş + tester onarı ister. */
export function RequireApproval() {
  const { session, loading, isApproved } = useAuth()

  // Onay geri alınırsa AuthProvider'daki Realtime aboneliği profili günceller;
  // bu guard yeniden render olup kullanıcıyı /waiting'e yönlendirir.
  if (loading) return <LoadingGate />
  if (!session) return <Navigate to="/login" replace />
  if (!isApproved) return <Navigate to="/waiting" replace />
  return <Outlet />
}

/** Giriş yapmış kullanıcıyı login/register sayfalarından uzağa tutar. */
export function GuestOnly() {
  const { session, loading } = useAuth()
  if (loading) return <LoadingGate />
  if (session) return <Navigate to="/app" replace />
  return <Outlet />
}
