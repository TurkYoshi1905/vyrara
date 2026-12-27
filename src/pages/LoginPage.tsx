import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { useAuth } from '@/context/auth-context'
import { AUTH_ROUTES, isUnconfirmedEmailError } from '@/lib/auth-flow'
import { errorMessage } from '@/lib/error-message'
import { useI18n } from '@/hooks/useI18n'
import { VERSION_LABEL } from '@/version'
import '@/styles/auth.css'

export function LoginPage() {
  const { signIn } = useAuth()
  const { t } = useI18n()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const next = searchParams.get('next')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await signIn(email, password)
      navigate(next?.startsWith('/invite/') ? next : '/app', { replace: true })
    } catch (cause) {
      if (isUnconfirmedEmailError(cause)) {
        navigate(`${AUTH_ROUTES.verify}?email=${encodeURIComponent(email.trim())}`, {
          replace: true,
        })
        return
      }
      setError(errorMessage(cause, t('auth.loginFailed')))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-layout">
      <aside className="auth-brand">
        <div className="auth-brand__top">
          <BrandMark size={46} />
          <span className="auth-brand__word">VYRARA</span>
        </div>

        <div className="auth-brand__center">
          <div className="pulse-line" aria-hidden="true">
            <span />
          </div>
          <h2>{t('app.tagline')}</h2>
          <p>{t('auth.brandLoginLead')}</p>
        </div>

        <div className="auth-brand__bottom">
          <span>REALTIME</span>
          <span>COMMUNITY</span>
          <span className="auth-brand__beta">{VERSION_LABEL.toUpperCase()}</span>
        </div>
      </aside>

      <section className="auth-panel">
        <div className="auth-card">
          <header className="auth-card__head">
            <span className="auth-eyebrow">// {t('auth.loginEyebrow')}</span>
            <h1>{t('auth.loginTitle')}</h1>
            <p>{t('auth.loginSubtitle')}</p>
          </header>

          {error && (
            <div className="auth-error" role="alert">
              <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit}>
            <label className="field">
              <span className="field__label">{t('auth.email')}</span>
              <span className="field__control">
                <i className="fa-regular fa-envelope" aria-hidden="true" />
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder={t('auth.emailPlaceholder')}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </span>
            </label>

            <label className="field">
              <span className="field__label">{t('auth.password')}</span>
              <span className="field__control">
                <i className="fa-solid fa-lock" aria-hidden="true" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="current-password"
                  placeholder={t('auth.passwordPlaceholder')}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
                <button
                  type="button"
                  className="field__toggle"
                  aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                  onClick={() => setShowPassword((value) => !value)}
                >
                  <i className={showPassword ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye'} />
                </button>
              </span>
            </label>

            <div className="auth-forgot-row">
              <Link className="auth-forgot-link" to={AUTH_ROUTES.forgot}>
                {t('auth.forgotPassword')}
              </Link>
            </div>

            <button className="btn btn--primary" type="submit" disabled={busy}>
              {busy ? (
                <>
                  <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" /> {t('chat.connecting')}
                </>
              ) : (
                <>
                  {t('auth.loginSubmit')}{' '}
                  <i className="fa-solid fa-arrow-right" aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <footer className="auth-card__foot">
            <span>{t('auth.noAccount')}</span>
            <Link to="/register">{t('auth.registerTitle')}</Link>
          </footer>
        </div>
      </section>
    </main>
  )
}
