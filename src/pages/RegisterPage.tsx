import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { useAuth } from '@/context/auth-context'
import { AUTH_ROUTES } from '@/lib/auth-flow'
import { errorMessage } from '@/lib/error-message'
import { markPendingRulesAccepted } from '@/lib/rules'
import { useI18n } from '@/hooks/useI18n'
import { VERSION_LABEL } from '@/version'
import '@/styles/auth.css'

export function RegisterPage() {
  const { signUp } = useAuth()
  const { t } = useI18n()
  const navigate = useNavigate()
  const [displayName, setDisplayName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [rulesAccepted, setRulesAccepted] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!rulesAccepted) {
      setError(t('auth.rulesRequiredError'))
      return
    }
    setError(null)
    setBusy(true)
    try {
      markPendingRulesAccepted(email)
      const { emailConfirmationRequired } = await signUp({ displayName, username, email, password })
      if (emailConfirmationRequired) {
        navigate(`${AUTH_ROUTES.verify}?email=${encodeURIComponent(email.trim())}`, {
          replace: true,
        })
        return
      }
      navigate(AUTH_ROUTES.app, { replace: true })
    } catch (cause) {
      setError(errorMessage(cause, t('auth.registerFailed')))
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
          <h2>{t('auth.registerBrandTitle')}</h2>
          <p>{t('auth.registerBrandLead')}</p>
        </div>

        <div className="auth-brand__bottom">
          <span>REALTIME</span>
          <span>COMMUNITY</span>
          <span className="auth-brand__beta">{VERSION_LABEL.toUpperCase()}</span>
        </div>
      </aside>

      <section className="auth-panel">
        <div className="auth-card auth-card--register">
          <header className="auth-card__head">
            <span className="auth-eyebrow">// {t('auth.registerEyebrow')}</span>
            <h1>{t('auth.registerTitle')}</h1>
            <p>{t('auth.registerSubtitle')}</p>
          </header>

          {error && (
            <div className="auth-error" role="alert">
              <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit}>
                <label className="field">
                  <span className="field__label">{t('auth.displayName')}</span>
                  <span className="field__control">
                    <i className="fa-regular fa-user" aria-hidden="true" />
                    <input
                      type="text"
                      name="displayName"
                      autoComplete="nickname"
                      placeholder={t('auth.displayNamePlaceholder')}
                      value={displayName}
                      onChange={(event) => setDisplayName(event.target.value)}
                      maxLength={40}
                      required
                    />
                  </span>
                  <span className="field__hint">{t('auth.displayNameHint')}</span>
                </label>

                <label className="field">
                  <span className="field__label">{t('auth.username')}</span>
                  <span className="field__control field__control--prefix">
                    <span className="field__prefix">@</span>
                    <input
                      type="text"
                      name="username"
                      autoComplete="username"
                      placeholder="kullanici_adi"
                      value={username}
                      onChange={(event) => setUsername(event.target.value.toLowerCase())}
                      pattern="[a-z0-9_]{3,20}"
                      title={t('auth.usernameTitle')}
                      maxLength={20}
                      required
                    />
                  </span>
                  <span className="field__hint">{t('auth.usernameHint')}</span>
                </label>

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
                      autoComplete="new-password"
                      placeholder={t('auth.passwordMinPlaceholder')}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      minLength={8}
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

                <label className="auth-rules-check">
                  <input
                    type="checkbox"
                    checked={rulesAccepted}
                    onChange={(event) => setRulesAccepted(event.target.checked)}
                    required
                  />
                  <span>
                    {t('auth.rulesAcceptPrefix')}{' '}
                    <Link to="/rules" target="_blank" rel="noopener noreferrer">
                      {t('auth.rulesLink')}
                    </Link>{' '}
                    {t('auth.rulesAcceptSuffix')}{' '}
                    <Link to="/gizlilik" target="_blank" rel="noopener noreferrer">
                      {t('common.privacy')}
                    </Link>
                  </span>
                </label>

                <button
                  className="btn btn--primary"
                  type="submit"
                  disabled={busy || !rulesAccepted}
                >
                  {busy ? (
                    <>
                      <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />{' '}
                      {t('auth.sending')}
                    </>
                  ) : (
                    <>
                      {t('auth.registerSubmit')}{' '}
                      <i className="fa-solid fa-arrow-right" aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>

              <footer className="auth-card__foot">
                <span>{t('auth.haveAccount')}</span>
                <Link to="/login">{t('auth.loginSubmit')}</Link>
              </footer>
        </div>
      </section>
    </main>
  )
}
