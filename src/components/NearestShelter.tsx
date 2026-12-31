import { useState, type ReactNode } from 'react'
import type { T } from '@/lib/i18n'
import type { NearShelter } from '@/lib/shelters'
import { Disclosure } from './Disclosure'
import { Building } from './Drawings'
import { ShelterDetails, STATUS_TEXT } from './ShelterDetails'

/** The answer most people open this page for, drawn large. */
export function NearestShelter({ s, mapButton, t }: { s: NearShelter; mapButton: ReactNode; t: T }) {
  const [open, setOpen] = useState(false)
  return (
    <article className="grid gap-x-4 md:grid-cols-2">
      <div className="bleed flex flex-col overflow-hidden bg-linear-to-b from-navy to-[#4b6d88] text-white md:rounded-lg lite:bg-none lite:bg-navy lite:pb-8">
        <p className="px-4 pt-1 text-lg font-medium md:px-6 md:pt-5">{t('shelter.nearest')}</p>
        <div className="mt-1 aspect-[360/178] w-full lite:hidden">
          <Building kind={s.kind} filled={s.occupiedFamilies / s.maxFamilies} />
        </div>
      </div>
      <div className="panel md:flex md:flex-col md:justify-center">
        <h2 className="title text-[1.625rem]">{s.name}</h2>
        <p className="mt-1.5 text-muted tabular-nums">
          {t('shelter.away', { n: s.km.toFixed(1) })}. {t('shelter.families', { n: s.occupiedFamilies, total: s.maxFamilies })}.{' '}
          <strong className={STATUS_TEXT[s.status]}>{t(`shelter.${s.status}`)}</strong>
        </p>
        <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] gap-2.5">
          <button type="button" className="btn btn-main" aria-expanded={open} aria-controls="nearest-details" onClick={() => setOpen(!open)}>
            {t('shelter.details')}
          </button>
          {mapButton}
        </div>
        <Disclosure id="nearest-details" open={open}>
          <div className="pt-4">
            <ShelterDetails s={s} t={t} />
          </div>
        </Disclosure>
      </div>
    </article>
  )
}
