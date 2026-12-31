const TONES = {
  blue: ['var(--head)', 'var(--rib)'],
  safe: ['#047857', '#036148'],
  help: ['#dc2626', '#b91c1c'],
} as const

/** The wavy edge of a corrugated yero roof, lined up with the ribs of `.roof`. Hidden in Ultra-Lite. */
export function YeroEdge({ tone }: { tone: keyof typeof TONES }) {
  const [light, dark] = TONES[tone]
  const id = `yero-${tone}`
  return (
    <svg width="100%" height="8" className="block lite:hidden" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-rib`}>
          <stop offset="0" stopColor={dark} />
          <stop offset="0.5" stopColor={light} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
        <pattern id={id} width="28" height="8" patternUnits="userSpaceOnUse">
          <path d="M0 0H28V5C22.5 5 19.5 8 14 8S5.5 5 0 5Z" fill={`url(#${id}-rib)`} />
        </pattern>
      </defs>
      <rect width="100%" height="8" fill={`url(#${id})`} />
    </svg>
  )
}
