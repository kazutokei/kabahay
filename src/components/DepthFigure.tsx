import { FLOOD, type FloodDepth } from '@/lib/reports'

const TALL = 64 // inches: an average Filipino adult

/** A person standing in the flood, drawn to scale. Decorative; the depth is always written beside it. */
export function DepthFigure({ depth, className = '' }: { depth: FloodDepth; className?: string }) {
  const top = 68 - (FLOOD[depth].inches / TALL) * 64
  const wave = `M0 ${top}q6-3 12 0t12 0 12 0 12 0V68H0Z`
  return (
    <svg viewBox="0 -4 48 74" className={className} aria-hidden="true">
      <g fill="currentColor">
        <circle cx="24" cy="10" r="6" />
        <path d="M17 18h14a4 4 0 0 1 4 4v17a2.5 2.5 0 0 1-5 0V68h-5V45h-2v23h-5V39a2.5 2.5 0 0 1-5 0V22a4 4 0 0 1 4-4Z" />
      </g>
      <path d={wave} fill="var(--water)" fillOpacity="0.82" />
    </svg>
  )
}
