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
      setError('Devam etmek için en az 13 yaşında olduğunu ve Platform Kurallarını kabul etmelisin.')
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
      setError(errorMessage(cause, 'Kayıt tamamlanamadı. Tekrar dene.'))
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
          <h2>Burada enerji var.</h2>
          <p>Topluluğa katıl, kanallarda yerini al ve gerçek zamanlı sohbete başla.</p>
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
            <span className="auth-eyebrow">// YENİ HESAP</span>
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
                      placeholder="Herkesin göreceği ad"
                      value={displayName}
                      onChange={(event) => setDisplayName(event.target.value)}
                      maxLength={40}
                      required
                    />
                  </span>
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
                      title="3-20 karakter; küçük harf, sayı ve alt çizgi"
                      maxLength={20}
                      required
                    />
                  </span>
                  <span className="field__hint">3-20 karakter · küçük harf, sayı, _</span>
                </label>

                <label className="field">
                  <span className="field__label">{t('auth.email')}</span>
                  <span className="field__control">
                    <i className="fa-regular fa-envelope" aria-hidden="true" />
                    <input
                      type="email"
                      name="email"
                      autoComplete="email"
                      placeholder="sen@ornek.com"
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
                      placeholder="En az 8 karakter"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      minLength={8}
                      required
                    />
                    <button
                      type="button"
                      className="field__toggle"
                      aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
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
                    En az 13 yaşındayım;{' '}
                    <Link to="/rules" target="_blank" rel="noopener noreferrer">
                      Vyrara Platform Kuralları
                    </Link>
                    ’nı okudum ve kabul ediyorum.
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
                      Gönderiliyor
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
