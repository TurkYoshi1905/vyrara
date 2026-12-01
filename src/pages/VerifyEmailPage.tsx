import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
import { AUTH_ROUTES, emailRedirectUrl, subscribeEmailVerified } from '@/lib/auth-flow'
import { errorMessage } from '@/lib/error-message'
import { supabase } from '@/lib/supabase'
import { VERSION_LABEL } from '@/version'
import '@/styles/waiting.css'
import '@/styles/auth.css'

export function VerifyEmailPage() {
  const { user, isVerified, signOut } = useAuth()
  const { t } = useI18n()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const email = user?.email ?? searchParams.get('email')?.trim() ?? ''

  const [checking, setChecking] = useState(false)
  const [resending, setResending] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (isVerified) {
      navigate(AUTH_ROUTES.app, { replace: true })
    }
  }, [isVerified, navigate])

  const checkVerification = useCallback(async () => {
    setChecking(true)
    setError(null)
    try {
      const { data: sessionData } = await supabase.auth.getSession()
      if (sessionData.session) {
        const { data: refreshed, error: refreshError } = await supabase.auth.refreshSession()
        if (!refreshError && refreshed.session?.user?.email_confirmed_at) {
          navigate(AUTH_ROUTES.app, { replace: true })
          return
        }
        const { data: userData } = await supabase.auth.getUser()
        if (userData.user?.email_confirmed_at) {
          navigate(AUTH_ROUTES.app, { replace: true })
          return
        }
      }
    } catch {
      // Ağ hatasında kullanıcı manuel tekrar deneyebilir.
    } finally {
      setChecking(false)
    }
  }, [navigate])

  useEffect(() => {
    const unsubscribe = subscribeEmailVerified(() => {
      void checkVerification()
    })

    function handleFocus() {
      if (document.visibilityState === 'visible') {
        void checkVerification()
      }
    }

    window.addEventListener('focus', handleFocus)
    document.addEventListener('visibilitychange', handleFocus)

    return () => {
      unsubscribe()
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', handleFocus)
    }
  }, [checkVerification])

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

  async function handleResend() {
    if (!email || resending || cooldown > 0) return
    setResending(true)
    setError(null)
    setNotice(null)
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: 'signup',
        email,
        options: {
          emailRedirectTo: emailRedirectUrl(AUTH_ROUTES.callback),
        },
      })
      if (resendError) throw resendError
      setNotice(t('auth.resendSuccess'))
      setCooldown(60)
    } catch (cause) {
      setError(errorMessage(cause, t('errors.generic')))
    } finally {
      setResending(false)
    }
  }

  return (
    <main className="waiting-layout">
      <div className="waiting-card">
        <div className="waiting-card__mark">
          <BrandMark size={58} />
          <i
            className="fa-regular fa-envelope-open waiting-card__hourglass"
            aria-hidden="true"
          />
        </div>

        <span className="auth-eyebrow">// {t('auth.verifyEyebrow')}</span>
        <h1>{t('auth.verifyTitle')}</h1>
        <p className="waiting-card__lead">{t('auth.verifyLead')}</p>

        <div className="waiting-status">
          <span className="waiting-status__dot" aria-hidden="true" />
          <span>{t('auth.verifyStatus')}</span>
        </div>

        <div className="waiting-rows">
          <div className="waiting-row">
            <span className="waiting-row__key">{t('auth.email')}</span>
            <span className="waiting-row__value">{email || '—'}</span>
          </div>
          <div className="waiting-row">
            <span className="waiting-row__key">{t('auth.verifyStateLabel')}</span>
            <span className="waiting-row__value waiting-row__value--muted">
              {t('auth.verifyPendingText')}
            </span>
          </div>
        </div>

        <div className="waiting-progress" aria-hidden="true">
          <span />
        </div>

        {error && (
          <div className="auth-error" role="alert">
            <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="waiting-status" role="status">
            <i className="fa-solid fa-check" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}

        <div className="waiting-actions">
          <button
            className="btn btn--ghost"
            type="button"
            onClick={() => void checkVerification()}
            disabled={checking}
          >
            <i
              className={checking ? 'fa-solid fa-circle-notch fa-spin' : 'fa-solid fa-rotate'}
              aria-hidden="true"
            />
            {checking ? t('chat.connecting') : t('auth.refresh')}
          </button>

          {email && (
            <button
              className="auth-card__resend"
              type="button"
              onClick={() => void handleResend()}
              disabled={resending || cooldown > 0}
            >
              <i className="fa-regular fa-paper-plane" aria-hidden="true" />
              {cooldown > 0 ? `${t('auth.resendWait')} (${cooldown}s)` : t('auth.resendEmail')}
            </button>
          )}

          {user ? (
            <button className="btn btn--quiet" type="button" onClick={() => void signOut()}>
              {t('auth.logout')}
            </button>
          ) : (
            <Link className="btn btn--quiet" to={AUTH_ROUTES.login}>
              {t('auth.backToLogin')}
            </Link>
          )}
        </div>

        <p className="waiting-card__foot">
          Vyrara Labs · {VERSION_LABEL} · Where the energy gathers.
        </p>
      </div>
    </main>
  )
}
