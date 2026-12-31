import type { T } from '@/lib/i18n'
import type { NearShelter, ShelterStatus } from '@/lib/shelters'

const BADGE: Record<ShelterStatus, string> = {
  open: 'bg-safe text-white',
  nearly_full: 'bg-alert-yellow text-[#0b0b0c]',
  full: 'bg-alert-red text-white',
}

export function ShelterCard({ s, t }: { s: NearShelter; t: T }) {
  const used = Math.round((s.occupiedFamilies / s.maxFamilies) * 100)
  return (
    <article className="panel">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg leading-snug font-bold">{s.name}</h2>
        <span className={`flex-none rounded-md px-2 py-0.5 text-sm font-bold ${BADGE[s.status]}`}>{t(`shelter.${s.status}`)}</span>
      </div>
      <p className="text-muted">
        {s.address} · {t('shelter.km', { n: s.km.toFixed(1) })}
      </p>
      <p className="mt-2 font-semibold">{t('shelter.families', { n: s.occupiedFamilies, total: s.maxFamilies })}</p>
      <div className="mt-1 h-2 overflow-hidden rounded-md bg-line lite:hidden" aria-hidden="true">
        <div className="h-full bg-fg" style={{ width: `${used}%` }} />
      </div>
      <p className="mt-2">{s.amenities.map((a) => t(`amenity.${a}`)).join(' · ')}</p>
      <p className="mt-2 text-sm text-muted">{t('shelter.sample')}</p>
    </article>
  )
}
