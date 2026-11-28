interface BrandMarkProps {
  size?: number
  className?: string
}

/** Keskin V + içinden geçen enerji nabzı. Vyrara'nın tek marka işareti. */
export function BrandMark({ size = 40, className = '' }: BrandMarkProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M5 8 L24 40 L43 8"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinejoin="miter"
        strokeLinecap="square"
      />
      <path
        d="M2 25 H11 L15 18 L20 32 L25 25 H46"
        stroke="var(--accent-acid)"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  )
}
