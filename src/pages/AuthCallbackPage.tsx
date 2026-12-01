import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { useI18n } from '@/hooks/useI18n'
import { AUTH_ROUTES, notifyEmailVerified } from '@/lib/auth-flow'
import { errorMessage } from '@/lib/error-message'
import { supabase } from '@/lib/supabase'
import '@/styles/waiting.css'
import '@/styles/auth.css'

export function AuthCallbackPage() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    async function completeAuth() {
      try {
        const errorDesc = searchParams.get('error_description')
        if (errorDesc) throw new Error(errorDesc)

        const code = searchParams.get('code')
        if (code) {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)
          if (exchangeError) throw exchangeError
        }

        const { data, error: sessionError } = await supabase.auth.getSession()
        if (sessionError) throw sessionError

        const type = searchParams.get('type')
        if (type === 'recovery') {
          if (active) navigate(AUTH_ROUTES.reset, { replace: true })
          return
        }

        if (data.session?.user?.email_confirmed_at) {
          notifyEmailVerified()
          if (active) navigate(AUTH_ROUTES.app, { replace: true })
          return
        }

        // Token hash henüz Auth state'ine yansımadıysa kısa süre bekle.
        const { data: userData } = await supabase.auth.getUser()
        if (userData.user?.email_confirmed_at) {
          notifyEmailVerified()
          if (active) navigate(AUTH_ROUTES.app, { replace: true })
          return
        }

        if (active) navigate(AUTH_ROUTES.verify, { replace: true })
      } catch (cause) {
        if (active) {
          setError(errorMessage(cause, t('auth.callbackError')))
        }
      }
    }

    void completeAuth()

    return () => {
      active = false
    }
  }, [navigate, searchParams, t])

  return (
    <main className="waiting-layout">
      <div className="waiting-card waiting-card--small">
        <div className="waiting-card__mark">
          <BrandMark size={54} />
        </div>

        <h1>{error ? t('auth.callbackFailedTitle') : t('auth.callbackTitle')}</h1>
        <p className="waiting-card__lead">
          {error ? error : t('auth.callbackLead')}
        </p>

        {error ? (
          <div className="waiting-actions">
            <Link className="btn btn--primary" to={AUTH_ROUTES.login}>
              {t('auth.backToLogin')}
            </Link>
          </div>
        ) : (
          <div className="waiting-progress" aria-hidden="true">
            <span />
          </div>
        )}
      </div>
    </main>
  )
}
