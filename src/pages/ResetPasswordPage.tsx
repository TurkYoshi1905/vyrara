import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { useI18n } from '@/hooks/useI18n'
import { AUTH_ROUTES } from '@/lib/auth-flow'
import { errorMessage } from '@/lib/error-message'
import { supabase } from '@/lib/supabase'
import { VERSION_LABEL } from '@/version'
import '@/styles/auth.css'

export function ResetPasswordPage() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (password.length < 8) {
      setError(t('auth.passwordMinError'))
      return
    }
    if (password !== confirm) {
      setError(t('auth.passwordMismatch'))
      return
    }
    setBusy(true)
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) throw updateError
      setDone(true)
      window.setTimeout(() => navigate(AUTH_ROUTES.app, { replace: true }), 1200)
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
          <p>{t('auth.resetBrandLead')}</p>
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
            <span className="auth-eyebrow">// {t('auth.resetEyebrow')}</span>
            <h1>{done ? t('auth.resetDoneTitle') : t('auth.resetTitle')}</h1>
            <p>{done ? t('auth.resetDoneLead') : t('auth.resetSubtitle')}</p>
          </header>

          {error && (
            <div className="auth-error" role="alert">
              <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {done ? (
            <div className="auth-confirm">
              <div className="auth-confirm__icon">
                <i className="fa-solid fa-check" aria-hidden="true" />
              </div>
              <Link className="btn btn--primary" to={AUTH_ROUTES.app}>
                {t('auth.goToApp')}
              </Link>
            </div>
          ) : (
            <form className="auth-form" onSubmit={handleSubmit}>
              <label className="field">
                <span className="field__label">{t('auth.newPassword')}</span>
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

              <label className="field">
                <span className="field__label">{t('auth.confirmPassword')}</span>
                <span className="field__control">
                  <i className="fa-solid fa-lock" aria-hidden="true" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="confirm"
                    autoComplete="new-password"
                    placeholder={t('auth.passwordAgainPlaceholder')}
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
                    minLength={8}
                    required
                  />
                </span>
              </label>

              <button className="btn btn--primary" type="submit" disabled={busy}>
                {busy ? (
                  <>
                    <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />{' '}
                    {t('auth.saving')}
                  </>
                ) : (
                  <>
                    {t('auth.resetSubmit')}{' '}
                    <i className="fa-solid fa-arrow-right" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  )
}
