import type { T } from '@/lib/i18n'

/** How far along someone is: one lamp lights up for each step. */
export function Lights({ n, total, t }: { n: number; total: number; t: T }) {
  return (
    <p className="flex items-center gap-2 text-sm text-muted tabular-nums">
      <span className="flex gap-1" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} data-on={i < n || undefined} className="light" />
        ))}
      </span>
      {t('tour.step', { n, total })}
    </p>
  )
}
