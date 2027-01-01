import type { ReactNode } from 'react'
import type { T } from '@/lib/i18n'
import type { NearShelter } from '@/lib/shelters'
import { Building } from './Drawings'

/** The answer most people open this page for, drawn large. */
export function NearestShelter({ s, town, mapButton, t }: { s: NearShelter; /** Set when measured from the town's center, which may be far from the person. */ town?: string; mapButton: ReactNode; t: T }) {
  return (
    <article className="grid grid-cols-[minmax(0,1fr)] gap-x-4 md:grid-cols-2">
      <div className="bleed flex flex-col overflow-hidden bg-linear-to-b from-navy to-[#4b6d88] text-white md:rounded-lg lite:bg-none lite:bg-navy lite:pb-8">
        <p className="px-4 pt-1 text-lg font-medium md:px-6 md:pt-5">{town ? t('shelter.nearestTown', { place: town }) : t('shelter.nearest')}</p>
        <div className="mt-1 aspect-[360/178] w-full lite:hidden">
          <Building kind={s.kind} />
        </div>
      </div>
      <div className="panel md:flex md:flex-col md:justify-center">
        <h2 className="title text-[min(1.625rem,11vw)] wrap-anywhere">{s.name}</h2>
        <p className="mt-1.5 text-muted wrap-anywhere">
          <span className="font-semibold tabular-nums">{t('shelter.away', { n: s.km.toFixed(1) })}</span>
          {s.address && `. ${s.address}`}
        </p>
        <CallFirst t={t} />
        {mapButton && <div className="mt-3 flex *:flex-auto">{mapButton}</div>}
      </div>
    </article>
  )
}

/** The app cannot see inside a center, so this always sits with the first one shown. */
export const CallFirst = ({ t }: { t: T }) => (
  <p className="mt-3 border-l-4 border-brand pl-3 leading-snug font-semibold">{t('shelter.confirm')}</p>
)
