import type { T } from '@/lib/i18n'
import type { NearShelter } from '@/lib/shelters'

/** One center in the list. */
export function ShelterRow({ s, t }: { s: NearShelter; t: T }) {
  return (
    <article className="road flex items-center gap-4 py-3">
      <span className="km-post lite:hidden" aria-hidden="true">
        <span className="title text-lg tabular-nums">{s.km.toFixed(1)}</span>
        <span className="text-xs font-bold">km</span>
      </span>
      <div className="min-w-0 flex-1 leading-snug wrap-anywhere">
        <h3 className="title text-lg">{s.name}</h3>
        <p className="sr-only lite:not-sr-only lite:text-muted">{t('shelter.away', { n: s.km.toFixed(1) })}</p>
        {s.address && <p className="mt-0.5 text-sm text-muted">{s.address}</p>}
      </div>
    </article>
  )
}
