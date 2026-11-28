import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { useAuth } from '@/context/auth-context'
import { errorMessage } from '@/lib/error-message'
import { getInviteServer, joinServer } from '@/lib/social'
import '@/styles/waiting.css'

type State = 'loading' | 'ready' | 'error' | 'joining'

export function InvitePage() {
  const { code } = useParams()
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const [state, setState] = useState<State>('loading')
  const [serverId, setServerId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (loading || !code) return
    void getInviteServer(code)
      .then((id) => {
        if (id) {
          setServerId(id)
          setState('ready')
        } else {
          setState('error')
        }
      })
      .catch((cause) => {
        setError(errorMessage(cause, 'Davet okunamadı.'))
        setState('error')
      })
  }, [code, loading])

  async function handleJoin() {
    if (!user || !serverId) return
    setState('joining')
    setError(null)
    try {
      await joinServer(serverId, user.id)
      localStorage.setItem(`vyrara.server.${user.id}`, serverId)
      navigate('/app', { replace: true })
    } catch (cause) {
      setError(errorMessage(cause, 'Sunucuya katılınamadı.'))
      setState('ready')
    }
  }

  return (
    <main className="waiting-layout">
      <div className="waiting-card waiting-card--small">
        <div className="waiting-card__mark">
          <BrandMark size={54} />
          <i className="fa-solid fa-link waiting-card__hourglass" aria-hidden="true" />
        </div>
        <span className="auth-eyebrow">// DAVET</span>
        <h1>{state === 'error' ? 'Davet geçersiz.' : 'Bir sunucu seni bekliyor.'}</h1>
        <p className="waiting-card__lead">
          {state === 'error'
            ? (error ?? 'Bu davet kodu bulunamadı veya süresi dolmuş olabilir.')
            : `Davet kodu: ${code}. Katıldığında sunucu listende görünür.`}
        </p>

        {state === 'loading' && (
          <div className="waiting-status">
            <span className="waiting-status__dot" /> DAVET KONTROL EDİLİYOR
          </div>
        )}

        {state === 'ready' && (
          <div className="waiting-actions">
            {user ? (
              <button className="btn btn--primary" type="button" onClick={() => void handleJoin()}>
                <i className="fa-solid fa-right-to-bracket" aria-hidden="true" /> Sunucuya katıl
              </button>
            ) : (
              <Link
                className="btn btn--primary"
                to={`/login?next=${encodeURIComponent(`/invite/${code}`)}`}
              >
                Katılmak için giriş yap
              </Link>
            )}
          </div>
        )}

        {state === 'error' && (
          <div className="waiting-actions">
            <Link className="btn btn--ghost" to="/login">
              Giriş ekranına dön
            </Link>
          </div>
        )}
      </div>
    </main>
  )
}
