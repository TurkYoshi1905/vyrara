import { useEffect, useState } from 'react'
import { Overlay } from '@/components/ui/Overlay'
import { useAuth } from '@/context/auth-context'
import { errorMessage } from '@/lib/error-message'
import { STATUS_OPTIONS } from '@/lib/status'
import { supabase } from '@/lib/supabase'
import { APP_VERSION, PHASE, RELEASE_DATE, VERSION_LABEL } from '@/version'
import type { MemberStatus } from '@/types/workspace'

type TabKey = 'account' | 'profile' | 'appearance' | 'security' | 'about'

const TABS: Array<{ key: TabKey; label: string; icon: string }> = [
  { key: 'account', label: 'Hesap', icon: 'fa-user' },
  { key: 'profile', label: 'Profil', icon: 'fa-id-card' },
  { key: 'appearance', label: 'Görünüm', icon: 'fa-palette' },
  { key: 'security', label: 'Güvenlik', icon: 'fa-shield-halved' },
  { key: 'about', label: 'Hakkında', icon: 'fa-circle-info' },
]

interface SettingsModalProps {
  open: boolean
  onClose: () => void
}

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const { profile, user, configured, refreshProfile, signOut } = useAuth()
  const [tab, setTab] = useState<TabKey>('account')
  const [displayName, setDisplayName] = useState(profile?.display_name ?? '')
  const [status, setStatus] = useState<MemberStatus>(profile?.status ?? 'online')
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [density, setDensity] = useState<'comfortable' | 'compact'>(() =>
    localStorage.getItem('vyrara.density') === 'compact' ? 'compact' : 'comfortable',
  )
  const [reduceMotion, setReduceMotion] = useState(
    () => localStorage.getItem('vyrara.reduceMotion') === 'true',
  )

  useEffect(() => {
    if (!open) return
    setDisplayName(profile?.display_name ?? '')
    setStatus(profile?.status ?? 'online')
    setNotice(null)
    setDensity(localStorage.getItem('vyrara.density') === 'compact' ? 'compact' : 'comfortable')
    setReduceMotion(localStorage.getItem('vyrara.reduceMotion') === 'true')
  }, [open, profile])

  useEffect(() => {
    document.documentElement.dataset.density = density
    document.documentElement.dataset.reduceMotion = String(reduceMotion)
  }, [density, reduceMotion])

  // Yalnızca modal gerçekten açıldığında yaz; kapalıyken varsayılanları bastırma.
  useEffect(() => {
    if (!open) return
    localStorage.setItem('vyrara.density', density)
    localStorage.setItem('vyrara.reduceMotion', String(reduceMotion))
  }, [open, density, reduceMotion])

  async function handleSaveProfile() {
    const clean = displayName.trim()
    if (clean.length < 2 || clean.length > 40) {
      setNotice({ kind: 'error', text: 'Görünen ad 2-40 karakter olmalı.' })
      return
    }
    setBusy(true)
    setNotice(null)
    try {
      if (configured && user) {
        const { error } = await supabase
          .from('profiles')
          .update({ display_name: clean, status })
          .eq('id', user.id)
        if (error) throw error
        await refreshProfile()
      }
      setNotice({
        kind: 'ok',
        text: configured ? 'Profil kaydedildi.' : 'Önizlemede yerel olarak değiştirildi.',
      })
    } catch (cause) {
      setNotice({ kind: 'error', text: errorMessage(cause, 'Profil kaydedilemedi.') })
    } finally {
      setBusy(false)
    }
  }

  async function handlePasswordReset() {
    if (!user?.email) return
    setBusy(true)
    setNotice(null)
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(user.email)
      if (error) throw error
      setNotice({ kind: 'ok', text: `Sıfırlama bağlantısı ${user.email} adresine gitti.` })
    } catch (cause) {
      setNotice({ kind: 'error', text: errorMessage(cause, 'Bağlantı gönderilemedi.') })
    } finally {
      setBusy(false)
    }
  }

  async function handleGlobalSignOut() {
    setBusy(true)
    try {
      await supabase.auth.signOut({ scope: 'global' })
    } finally {
      setBusy(false)
      onClose()
    }
  }

  return (
    <Overlay open={open} onClose={onClose} labelledBy="settings-title" className="settings-modal">
      <header className="settings-header">
        <div>
          <span className="auth-eyebrow">// AYARLAR</span>
          <h2 id="settings-title">Kendi alanın.</h2>
        </div>
        <button className="modal-close" type="button" onClick={onClose} aria-label="Kapat">
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>

      <div className="settings-layout">
        <nav className="settings-tabs" aria-label="Ayarlar bölümleri">
          {TABS.map((item) => (
            <button
              key={item.key}
              className={`settings-tabs__item ${tab === item.key ? 'is-active' : ''}`}
              type="button"
              onClick={() => {
                setTab(item.key)
                setNotice(null)
              }}
              aria-current={tab === item.key ? 'true' : undefined}
            >
              <i className={`fa-solid ${item.icon}`} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="settings-content">
          {notice && (
            <div className={`settings-notice settings-notice--${notice.kind}`} role="status">
              <i
                className={`fa-solid ${notice.kind === 'ok' ? 'fa-circle-check' : 'fa-triangle-exclamation'}`}
                aria-hidden="true"
              />
              <span>{notice.text}</span>
            </div>
          )}

          {tab === 'account' && (
            <section className="settings-section">
              <h3>Hesap bilgileri</h3>
              <p className="settings-lead">Oturumunu ve kimliğini buradan yönet.</p>
              <div className="settings-rows">
                <div className="settings-row">
                  <span>E-posta</span>
                  <strong>{user?.email ?? '—'}</strong>
                </div>
                <div className="settings-row">
                  <span>Kullanıcı adı</span>
                  <strong>@{profile?.username ?? '—'}</strong>
                </div>
                <div className="settings-row">
                  <span>Sürüm</span>
                  <strong>{VERSION_LABEL}</strong>
                </div>
              </div>
              <button
                className="btn btn--ghost settings-action"
                type="button"
                onClick={() => void handlePasswordReset()}
                disabled={busy || !configured}
              >
                <i className="fa-solid fa-envelope" aria-hidden="true" />
                Şifre sıfırlama bağlantısı gönder
              </button>
            </section>
          )}

          {tab === 'profile' && (
            <section className="settings-section">
              <h3>Profil</h3>
              <p className="settings-lead">Diğer üyeler seni böyle görecek.</p>
              <label className="field">
                <span className="field__label">Görünen ad</span>
                <span className="field__control">
                  <i className="fa-regular fa-user" aria-hidden="true" />
                  <input
                    type="text"
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    maxLength={40}
                  />
                </span>
              </label>
              <div className="field">
                <span className="field__label">Durum</span>
                <div className="settings-status-grid">
                  {STATUS_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      className={`settings-status ${status === option.value ? 'is-active' : ''}`}
                      type="button"
                      onClick={() => setStatus(option.value)}
                    >
                      <i
                        className={`fa-solid ${option.icon} status-${option.value}`}
                        aria-hidden="true"
                      />
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
              <button
                className="btn btn--primary settings-action"
                type="button"
                onClick={() => void handleSaveProfile()}
                disabled={busy}
              >
                {busy ? (
                  <>
                    <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />{' '}
                    Kaydediliyor
                  </>
                ) : (
                  <>
                    Değişiklikleri kaydet <i className="fa-solid fa-check" aria-hidden="true" />
                  </>
                )}
              </button>
            </section>
          )}

          {tab === 'appearance' && (
            <section className="settings-section">
              <h3>Görünüm</h3>
              <p className="settings-lead">Arayüz senin ritmine uysun.</p>
              <div className="settings-choice">
                <span>
                  <strong>Yoğunluk</strong>
                  <small>Satır aralığı ve panel boşlukları</small>
                </span>
                <div className="settings-segment">
                  <button
                    className={density === 'comfortable' ? 'is-active' : ''}
                    type="button"
                    onClick={() => setDensity('comfortable')}
                  >
                    Rahat
                  </button>
                  <button
                    className={density === 'compact' ? 'is-active' : ''}
                    type="button"
                    onClick={() => setDensity('compact')}
                  >
                    Sıkı
                  </button>
                </div>
              </div>
              <div className="settings-choice">
                <span>
                  <strong>Hareketi azalt</strong>
                  <small>Nabız ve geçiş animasyonlarını durdur</small>
                </span>
                <button
                  className={`settings-toggle ${reduceMotion ? 'is-on' : ''}`}
                  type="button"
                  role="switch"
                  aria-checked={reduceMotion}
                  aria-label="Hareketi azalt"
                  onClick={() => setReduceMotion((value) => !value)}
                >
                  <span />
                </button>
              </div>
              <p className="settings-footnote">Tercihler bu tarayıcıda saklanır.</p>
            </section>
          )}

          {tab === 'security' && (
            <section className="settings-section">
              <h3>Güvenlik</h3>
              <p className="settings-lead">Oturumları kontrol altında tut.</p>
              <div className="settings-rows">
                <div className="settings-row">
                  <span>Oturum durumu</span>
                  <strong className="status-online">Aktif</strong>
                </div>
                <div className="settings-row">
                  <span>Koruma</span>
                  <strong>Row Level Security</strong>
                </div>
              </div>
              <button
                className="btn btn--ghost settings-action"
                type="button"
                onClick={() => void handleGlobalSignOut()}
                disabled={busy || !configured}
              >
                <i className="fa-solid fa-right-from-bracket" aria-hidden="true" />
                Tüm cihazlardan çık
              </button>
              <button
                className="btn btn--quiet settings-action"
                type="button"
                onClick={() => void signOut()}
              >
                Bu cihazdan çık
              </button>
            </section>
          )}

          {tab === 'about' && (
            <section className="settings-section">
              <h3>Vyrara</h3>
              <p className="settings-lead">Where the energy gathers.</p>
              <div className="settings-rows">
                <div className="settings-row">
                  <span>Sürüm</span>
                  <strong>{APP_VERSION}</strong>
                </div>
                <div className="settings-row">
                  <span>Kanal</span>
                  <strong>{PHASE}</strong>
                </div>
                <div className="settings-row">
                  <span>Yayın tarihi</span>
                  <strong>{RELEASE_DATE}</strong>
                </div>
              </div>
              <p className="settings-footnote">Vyrara Labs · AGPL-3.0</p>
            </section>
          )}
        </div>
      </div>
    </Overlay>
  )
}
