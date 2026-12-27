import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { useI18n } from '@/hooks/useI18n'
import { AUTH_ROUTES, emailRedirectUrl } from '@/lib/auth-flow'
import { errorMessage } from '@/lib/error-message'
import { supabase } from '@/lib/supabase'
import { VERSION_LABEL } from '@/version'
import '@/styles/auth.css'

export function ForgotPasswordPage() {
  const { t } = useI18n()
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!email.trim() || busy) return
    setBusy(true)
    setError(null)
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: emailRedirectUrl(AUTH_ROUTES.reset),
      })
      if (resetError) throw resetError
      setSent(true)
    } catch (cause) {
      setError(errorMessage(cause, t('errors.generic')))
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
          <p>{t('auth.forgotBrandLead')}</p>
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
            <span className="auth-eyebrow">// {t('auth.forgotEyebrow')}</span>
            <h1>{sent ? t('auth.forgotSentTitle') : t('auth.forgotTitle')}</h1>
            <p>{sent ? t('auth.forgotSentLead') : t('auth.forgotSubtitle')}</p>
          </header>

          {error && (
            <div className="auth-error" role="alert">
              <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {sent ? (
            <div className="auth-confirm">
              <div className="auth-confirm__icon">
                <i className="fa-regular fa-envelope" aria-hidden="true" />
              </div>
              <p>
                <strong>{email.trim()}</strong> — {t('auth.forgotSentDetail')}
              </p>
              <Link className="btn btn--ghost" to={AUTH_ROUTES.login}>
                {t('auth.backToLogin')}
              </Link>
            </div>
          ) : (
            <>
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

                <button className="btn btn--primary" type="submit" disabled={busy}>
                  {busy ? (
                    <>
                      <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />{' '}
                      {t('auth.sending')}
                    </>
                  ) : (
                    <>
                      {t('auth.forgotSubmit')}{' '}
                      <i className="fa-solid fa-arrow-right" aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>

              <footer className="auth-card__foot">
                <span>{t('auth.rememberedPassword')}</span>
                <Link to={AUTH_ROUTES.login}>{t('auth.loginSubmit')}</Link>
              </footer>
            </>
          )}
        </div>
      </section>
    </main>
  )
}
