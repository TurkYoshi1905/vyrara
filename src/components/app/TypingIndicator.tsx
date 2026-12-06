interface TypingIndicatorProps {
  names: string[]
}

export function TypingIndicator({ names }: TypingIndicatorProps) {
  if (names.length === 0) return null

  let label: string
  if (names.length === 1) {
    label = `${names[0]} yazıyor`
  } else if (names.length === 2) {
    label = `${names[0]} ve ${names[1]} yazıyor`
  } else if (names.length === 3) {
    label = `${names[0]}, ${names[1]} ve ${names[2]} yazıyor`
  } else {
    label = 'Birden fazla kullanıcı yazıyor'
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
