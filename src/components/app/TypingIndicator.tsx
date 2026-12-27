import { useI18n } from '@/hooks/useI18n'

interface TypingIndicatorProps {
  names: string[]
}

export function TypingIndicator({ names }: TypingIndicatorProps) {
  const { t } = useI18n()
  if (names.length === 0) return null

  let label: string
  if (names.length === 1) {
    label = t('typing.one').replace('{name}', names[0])
  } else if (names.length === 2) {
    label = t('typing.two').replace('{a}', names[0]).replace('{b}', names[1])
  } else if (names.length === 3) {
    label = t('typing.three')
      .replace('{a}', names[0])
      .replace('{b}', names[1])
      .replace('{c}', names[2])
  } else {
    label = t('common.typingMultiple')
  }

  return (
    <div className="typing-indicator" role="status" aria-live="polite">
      <span className="typing-dots" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
      <span className="typing-indicator__text">{label}...</span>
    </div>
  )
}
