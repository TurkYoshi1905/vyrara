import { useEffect, useState } from 'react'
import { Avatar } from '@/components/ui/Avatar'
import { AvatarUpload } from '@/components/ui/AvatarUpload'
import { Overlay } from '@/components/ui/Overlay'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
import { errorMessage } from '@/lib/error-message'
import { STATUS_OPTIONS, statusLabel } from '@/lib/status'
import { supabase } from '@/lib/supabase'
import type { MemberStatus } from '@/types/workspace'
import { VERSION_LABEL } from '@/version'

interface ProfileModalProps {
  open: boolean
  onClose: () => void
  onBack?: () => void
}

export function ProfileModal({ open, onClose, onBack }: ProfileModalProps) {
  const { t } = useI18n()
  const { profile, user, refreshProfile } = useAuth()
  const [displayName, setDisplayName] = useState(profile?.display_name ?? '')
  const [bio, setBio] = useState(profile?.bio ?? '')
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url ?? '')
  const [bannerUrl, setBannerUrl] = useState(profile?.banner_url ?? '')
  const [status, setStatus] = useState<MemberStatus>(profile?.status ?? 'online')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)

  useEffect(() => {
    if (!open) return
    setDisplayName(profile?.display_name ?? '')
    setBio(profile?.bio ?? '')
    setAvatarUrl(profile?.avatar_url ?? '')
    setBannerUrl(profile?.banner_url ?? '')
    setStatus(profile?.status ?? 'online')
    setNotice(null)
  }, [open, profile])

  async function handleSave() {
    const clean = displayName.trim()
    if (clean.length < 2 || clean.length > 40) {
      setNotice({ kind: 'error', text: t('profileEdit.displayNameRule') })
      return
    }
    if (!user) return

    setBusy(true)
    setNotice(null)
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          display_name: clean,
          bio: bio.trim() || null,
          avatar_url: avatarUrl.trim() || null,
          banner_url: bannerUrl.trim() || null,
          status,
        })
        .eq('id', user.id)
      if (error) throw error
      await refreshProfile()
      setNotice({ kind: 'ok', text: t('profileEdit.savedNotice') })
    } catch (cause) {
      setNotice({ kind: 'error', text: errorMessage(cause, t('profileEdit.saveFailed')) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Overlay
      open={open}
      onClose={onClose}
      labelledBy="profile-modal-title"
      className="settings-modal profile-modal"
    >
      <header className="modal-head">
        <div>
          <span className="auth-eyebrow">{t('profileEdit.eyebrow')}</span>
          <h2 id="profile-modal-title">{t('profileEdit.title')}</h2>
        </div>
        <button className="modal-close" type="button" onClick={onClose} aria-label={t('common.close')}>
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>

      <div className="profile-modal__body">
        <aside className="profile-preview" aria-label={t('profileEdit.preview')}>
          <div
            className="profile-preview__banner"
            style={bannerUrl.trim() ? { backgroundImage: `url(${bannerUrl.trim()})` } : undefined}
          >
            <span className="profile-preview__pulse" aria-hidden="true" />
          </div>
          <div className="profile-preview__identity">
            <Avatar
              className={`profile-preview__avatar status-${status}`}
              src={avatarUrl.trim() || null}
              name={displayName.trim() || profile?.display_name || 'V'}
              status={status}
              size={64}
            />
            <h3>{displayName.trim() || t('profileEdit.displayName')}</h3>
            <span className="profile-preview__handle">@{profile?.username ?? 'kullanici'}</span>
            <span className={`profile-preview__status status-${status}`}>
              <i className="fa-solid fa-circle" aria-hidden="true" /> {statusLabel(status, t)}
            </span>
          </div>
          <p className="profile-preview__bio">
            {bio.trim() || t('profileEdit.bioHint')}
          </p>
          <span className="profile-preview__foot">Vyrara · {VERSION_LABEL}</span>
        </aside>

        <div className="settings-content profile-form">
          {notice && (
            <div className={`settings-notice settings-notice--${notice.kind}`} role="status">
              <i
                className={`fa-solid ${notice.kind === 'ok' ? 'fa-circle-check' : 'fa-triangle-exclamation'}`}
                aria-hidden="true"
              />
              <span>{notice.text}</span>
            </div>
          )}

          <div className="profile-upload-row">
            <AvatarUpload
              userId={user?.id ?? null}
              value={avatarUrl}
              prefix="avatar"
              label={t('profileEdit.avatarUpload')}
              onUploaded={(url) => setAvatarUrl(url)}
            />
            <AvatarUpload
              userId={user?.id ?? null}
              value={bannerUrl}
              prefix="banner"
              label={t('profileEdit.bannerUpload')}
              onUploaded={(url) => setBannerUrl(url)}
            />
          </div>

          <label className="field">
            <span className="field__label">{t('profileEdit.displayName')}</span>
            <span className="field__control">
              <i className="fa-regular fa-user" aria-hidden="true" />
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={40}
              />
            </span>
          </label>

          <label className="field">
            <span className="field__label">{t('friends.username')}</span>
            <span className="field__control field__control--prefix">
              <span className="field__prefix">@</span>
              <input value={profile?.username ?? ''} readOnly aria-readonly="true" />
            </span>
            <span className="field__hint">{t('profileEdit.usernameHint')}</span>
          </label>

          <label className="field">
            <span className="field__label">
              {t('profileEdit.about')} <span className="field__counter">{bio.length}/160</span>
            </span>
            <textarea
              className="profile-textarea"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={160}
              placeholder={t('profileEdit.bioPlaceholder')}
              rows={3}
            />
          </label>

          <label className="field">
            <span className="field__label">{t('profileEdit.avatarUrl')}</span>
            <span className="field__control">
              <i className="fa-regular fa-image" aria-hidden="true" />
              <input
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://..."
              />
            </span>
          </label>

          <label className="field">
            <span className="field__label">{t('profileEdit.bannerUrl')}</span>
            <span className="field__control">
              <i className="fa-solid fa-panorama" aria-hidden="true" />
              <input
                value={bannerUrl}
                onChange={(e) => setBannerUrl(e.target.value)}
                placeholder="https://..."
              />
            </span>
          </label>

          <div className="field">
            <span className="field__label">{t('profileEdit.status')}</span>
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
                  {t(option.labelKey)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <footer className="profile-modal__footer">
        <button
          className="btn btn--ghost"
          type="button"
          onClick={onBack ?? onClose}
          disabled={busy}
        >
          <i className="fa-solid fa-arrow-left" aria-hidden="true" /> {t('crop.back')}
        </button>
        <button
          className="btn btn--primary"
          type="button"
          disabled={busy}
          onClick={() => void handleSave()}
        >
          {busy ? (
            <>
              <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />{' '}
              {t('crop.saving')}
            </>
          ) : (
            <>
              <i className="fa-solid fa-check" aria-hidden="true" /> {t('crop.save')}
            </>
          )}
        </button>
      </footer>
    </Overlay>
  )
}
