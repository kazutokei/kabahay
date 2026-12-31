import { Accessibility, Droplet, PawPrint, Stethoscope, Zap, type LucideIcon } from 'lucide-react'
import type { T } from '@/lib/i18n'
import type { Amenity, NearShelter, ShelterStatus } from '@/lib/shelters'

const BADGE: Record<ShelterStatus, string> = {
  open: 'bg-safe text-white',
  nearly_full: 'bg-alert-yellow text-[#0b0b0c]',
  full: 'bg-alert-red text-white',
}
const BAR: Record<ShelterStatus, string> = { open: 'bg-safe', nearly_full: 'bg-[#eab308]', full: 'bg-alert-red' }
const ICON: Record<Amenity, LucideIcon> = {
  generator: Zap,
  medical: Stethoscope,
  water: Droplet,
  pet_friendly: PawPrint,
  accessible: Accessibility,
}

export function ShelterCard({ s, t }: { s: NearShelter; t: T }) {
  const used = Math.round((s.occupiedFamilies / s.maxFamilies) * 100)
  return (
    <article className="card flex flex-col">
      <div className="flex items-start justify-between gap-3">
        <h2 className="h2">{s.name}</h2>
        <p className="flex-none pt-0.5 text-sm font-bold whitespace-nowrap text-fg tabular-nums">{t('shelter.km', { n: s.km.toFixed(1) })}</p>
      </div>
      <p className="mt-0.5 text-sm text-muted">{s.address}</p>
      <p className="mt-3 flex flex-wrap items-center gap-2">
        <span className={`tag ${BADGE[s.status]}`}>{t(`shelter.${s.status}`)}</span>
        <span className="text-sm font-semibold tabular-nums">{t('shelter.families', { n: s.occupiedFamilies, total: s.maxFamilies })}</span>
      </p>
      <div className="mt-2 h-2 overflow-hidden rounded-[3px] bg-panel lite:hidden" aria-hidden="true">
        <div className={`h-full rounded-[3px] ${BAR[s.status]}`} style={{ width: `${used}%` }} />
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-3.5 gap-y-1.5 text-xs font-medium text-fg sm:text-sm">
        {s.amenities.map((a) => {
          const Icon = ICON[a]
          return (
            <li key={a} className="inline-flex items-center gap-1.5">
              <Icon size={15} className="text-muted" aria-hidden="true" />
              {t(`amenity.${a}`)}
            </li>
          )
        })}
      </ul>
      <p className="mt-auto pt-3 text-xs text-muted">
        <span className="block border-t border-line/70 pt-2.5">{t('shelter.sample')}</span>
      </p>
    </article>
  )
}
