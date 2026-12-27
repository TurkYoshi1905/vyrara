import { Overlay } from '@/components/ui/Overlay'
import { useI18n } from '@/hooks/useI18n'
import { SERVER_MEMBER_LIMIT } from '@/lib/workspace'

interface ServerLimitModalProps {
  open: boolean
  onClose: () => void
}

export function ServerLimitModal({ open, onClose }: ServerLimitModalProps) {
  const { t } = useI18n()

  return (
    <Overlay
      open={open}
      onClose={onClose}
      labelledBy="server-limit-title"
      className="small-modal server-limit-modal"
    >
      <div className="server-limit">
        <div className="server-limit__icon" aria-hidden="true">
          <i className="fa-solid fa-layer-group" />
        </div>
        <span className="auth-eyebrow">// {t('serverLimit.eyebrow')}</span>
        <h2 id="server-limit-title">{t('serverLimit.title')}</h2>
        <p>{t('serverLimit.lead')}</p>

        <div className="server-limit__meter" aria-hidden="true">
          <span />
        </div>
        <p className="server-limit__count">
          {SERVER_MEMBER_LIMIT} / {SERVER_MEMBER_LIMIT} {t('serverLimit.servers')}
        </p>

        <button type="button" className="btn btn--primary server-limit__action" onClick={onClose}>
          {t('serverLimit.action')}
        </button>
      </div>
    </Overlay>
  )
}
