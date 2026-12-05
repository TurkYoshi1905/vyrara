interface BrandMarkProps {
  size?: number
  className?: string
}

/** Vyrara minimalist siyah V logosu. */
export function BrandMark({ size = 40, className = '' }: BrandMarkProps) {
  return (
    <img
      src="/vyrara-logo.svg"
      alt="Vyrara"
      width={size}
      height={size}
      draggable={false}
      className={className ? `brand-mark ${className}` : 'brand-mark'}
      style={{
        width: size,
        height: size,
        display: 'block',
        flexShrink: 0,
        borderRadius: Math.max(6, Math.round(size * 0.22)),
      }}
    />
  )
}
