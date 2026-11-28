import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { useAuth } from '@/context/auth-context'
import { errorMessage } from '@/lib/error-message'
import { VERSION_LABEL } from '@/version'
import '@/styles/auth.css'

export function LoginPage() {
  const { signIn, configured } = useAuth()
  const navigate = useNavigate()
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
      navigate('/app', { replace: true })
    } catch (cause) {
      setError(errorMessage(cause, 'Giriş yapılamadı. Tekrar dene.'))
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
          <h2>Where the energy gathers.</h2>
          <p>İnsanlar, kanallar ve konuşmalar — tek bir nabızda.</p>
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
            <span className="auth-eyebrow">// GERİ DÖNÜŞ</span>
            <h1>Yeniden hoş geldin.</h1>
            <p>Kaldığın yerden devam et.</p>
          </header>

          {!configured && (
            <div className="auth-notice" role="status">
              <i className="fa-solid fa-plug-circle-xmark" aria-hidden="true" />
              <span>
                Supabase bağlantısı henüz yok. <code>.env.local</code> dosyasını doldur.
              </span>
            </div>
          )}

          {error && (
            <div className="auth-error" role="alert">
              <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit}>
            <label className="field">
              <span className="field__label">E-posta</span>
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
              <span className="field__label">Şifre</span>
              <span className="field__control">
                <i className="fa-solid fa-lock" aria-hidden="true" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="current-password"
                  placeholder="Şifren"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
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

            <button className="btn btn--primary" type="submit" disabled={busy || !configured}>
              {busy ? (
                <>
                  <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" /> Bağlanıyor
                </>
              ) : (
                <>
                  İçeri gir <i className="fa-solid fa-arrow-right" aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <footer className="auth-card__foot">
            <span>Henüz yok musun?</span>
            <Link to="/register">Hesap aç</Link>
          </footer>
        </div>
      </section>
    </main>
  )
}
