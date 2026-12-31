/** Bubong: one person under one roof line. Decorative; the name is always written beside it. */
export function Logo({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <path d="M5 39 L25 13 L59 39" stroke="currentColor" strokeWidth="10" strokeLinejoin="miter" />
      <circle cx="29" cy="47" r="8" fill="currentColor" />
    </svg>
  )
}
