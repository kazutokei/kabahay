import { Accessibility, Droplet, PawPrint, Stethoscope, Zap, type LucideIcon } from 'lucide-react'
import type { T } from '@/lib/i18n'
import type { Amenity, NearShelter, ShelterStatus } from '@/lib/shelters'

const ICON: Record<Amenity, LucideIcon> = {
  generator: Zap,
  medical: Stethoscope,
  water: Droplet,
  pet_friendly: PawPrint,
  accessible: Accessibility,
}
export const STATUS_TEXT: Record<ShelterStatus, string> = {
  open: 'text-[#14754a] dark:text-[#6ee7b7]',
  nearly_full: 'text-[#9a4a00] dark:text-[#fdba74]',
  full: 'text-[#a81d25] dark:text-[#fca5a5]',
}
const STATUS_BAR: Record<ShelterStatus, string> = { open: 'bg-[#14754a]', nearly_full: 'bg-[#c26a0a]', full: 'bg-call' }

export function FullnessBar({ s, className = '' }: { s: NearShelter; className?: string }) {
  return (
    <span className={`block h-1.5 overflow-hidden rounded-full bg-line lite:hidden ${className}`} aria-hidden="true">
      <span className={`block h-full rounded-full ${STATUS_BAR[s.status]}`} style={{ width: `${(s.occupiedFamilies / s.maxFamilies) * 100}%` }} />
    </span>
  )
}

/** Address, the exact count, and what the center offers. Lists show only the bar and the word: in a storm a count is soon out of date. */
export function ShelterDetails({ s, t }: { s: NearShelter; t: T }) {
  return (
    <>
      <p>{s.address}</p>
      <p className="mt-1 text-muted tabular-nums">{t('shelter.families', { n: s.occupiedFamilies, total: s.maxFamilies })}</p>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
        {s.amenities.map((a) => {
          const Icon = ICON[a]
          return (
            <li key={a} className="inline-flex items-center gap-1.5">
              <Icon size={18} className="flex-none text-brand" aria-hidden="true" />
              {t(`amenity.${a}`)}
            </li>
          )
        })}
      </ul>
    </>
  )
}
