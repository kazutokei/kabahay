const TONES = {
  blue: ['var(--head)', 'var(--rib)'],
  safe: ['#047857', '#036148'],
} as const

/** The wavy edge of a corrugated yero roof. Hidden in Ultra-Lite. */
export function YeroEdge({ tone }: { tone: keyof typeof TONES }) {
  const [light, dark] = TONES[tone]
  const id = `yero-${tone}`
  return (
    <svg width="100%" height="12" className="block lite:hidden" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-rib`}>
          <stop offset="0" stopColor={dark} />
          <stop offset="0.5" stopColor={light} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
        <pattern id={id} width="20" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 0H20V8C16 8 14 12 10 12S4 8 0 8Z" fill={`url(#${id}-rib)`} />
        </pattern>
      </defs>
      <rect width="100%" height="12" fill={`url(#${id})`} />
    </svg>
  )
}
