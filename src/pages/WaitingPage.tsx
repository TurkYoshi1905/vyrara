import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
import { VERSION_LABEL } from '@/version'
import '@/styles/waiting.css'

export function WaitingPage() {
  const { user, profile, isApproved, refreshProfile, signOut } = useAuth()
  const { t } = useI18n()
  const navigate = useNavigate()
  const [checking, setChecking] = useState(false)

  // Onay Realtime ile profil state'ine düşer; zamanlı istek yok.
  useEffect(() => {
    if (isApproved) navigate('/app', { replace: true })
  }, [isApproved, navigate])

  async function handleCheck() {
    setChecking(true)
    try {
      await refreshProfile()
    } finally {
      setChecking(false)
    }
  }

  return (
    <main className="waiting-layout">
      <div className="waiting-card">
        <div className="waiting-card__mark">
          <BrandMark size={58} />
          <i className="fa-solid fa-hourglass-half waiting-card__hourglass" aria-hidden="true" />
        </div>

        <span className="auth-eyebrow">// TESTER KAPISI</span>
        <h1>{t('auth.waitingTitle')}</h1>
        <p className="waiting-card__lead">{t('auth.waitingLead')}</p>

        <div className="waiting-status">
          <span className="waiting-status__dot" aria-hidden="true" />
          <span>{t('auth.waitingStatus')}</span>
        </div>

        <div className="waiting-rows">
          <div className="waiting-row">
            <span className="waiting-row__key">E-posta</span>
            <span className="waiting-row__value">{user?.email ?? '—'}</span>
          </div>
          <div className="waiting-row">
            <span className="waiting-row__key">Kullanıcı adı</span>
            <span className="waiting-row__value">@{profile?.username ?? '—'}</span>
          </div>
          <div className="waiting-row">
            <span className="waiting-row__key">Durum</span>
            <span className="waiting-row__value waiting-row__value--muted">
              Supabase onayı bekleniyor
            </span>
          </div>
        </div>

        <div className="waiting-progress" aria-hidden="true">
          <span />
        </div>

        <div className="waiting-actions">
          <button
            className="btn btn--ghost"
            type="button"
            onClick={handleCheck}
            disabled={checking}
          >
            <i
              className={checking ? 'fa-solid fa-circle-notch fa-spin' : 'fa-solid fa-rotate'}
              aria-hidden="true"
            />
            {checking ? t('chat.connecting') : t('auth.refresh')}
          </button>
          <button className="btn btn--quiet" type="button" onClick={() => void signOut()}>
            {t('auth.logout')}
          </button>
        </div>

        <p className="waiting-card__foot">
          Vyrara Labs · {VERSION_LABEL} · Where the energy gathers.
        </p>
      </div>
    </main>
  )
}
