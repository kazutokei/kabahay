import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import type { T } from '@/lib/i18n'
import type { NearShelter } from '@/lib/shelters'
import { Disclosure } from './Disclosure'
import { FullnessBar, ShelterDetails, STATUS_TEXT } from './ShelterDetails'

/** One center in the list. Tapping it opens the details in place. */
export function ShelterRow({ s, t }: { s: NearShelter; t: T }) {
  const [open, setOpen] = useState(false)
  return (
    <article className="road">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${s.id}-details`}
          onClick={() => setOpen(!open)}
          className="flex w-full items-center gap-4 py-3 text-left transition-transform duration-150 active:scale-[0.99]"
        >
          <span className="km-post lite:hidden" aria-hidden="true">
            <span className="title text-lg tabular-nums">{s.km < 100 ? s.km.toFixed(1) : Math.round(s.km)}</span>
            <span className="text-xs font-bold">km</span>
          </span>
          <span className="min-w-0 flex-1 wrap-anywhere">
            <span className="title block text-lg">{s.name}</span>
            <span className="mt-0.5 flex flex-wrap items-baseline gap-x-3">
              <span className="sr-only lite:not-sr-only lite:text-muted">{t('shelter.away', { n: s.km.toFixed(1) })}</span>
              <span className={`font-bold ${STATUS_TEXT[s.status]}`}>{t(`shelter.${s.status}`)}</span>
            </span>
            <FullnessBar s={s} className="mt-1.5" />
          </span>
          <ChevronDown size={18} className={`flex-none text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
      </h3>
      <Disclosure id={`${s.id}-details`} open={open}>
        <div className="pb-4 pl-[4.75rem] lite:pl-0">
          <ShelterDetails s={s} t={t} />
        </div>
      </Disclosure>
    </article>
  )
}
