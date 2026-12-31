import { Phone } from 'lucide-react'
import type { T } from '@/lib/i18n'

// Only numbers confirmed nationwide. Coast Guard and NDRRMC lines were left out because
// published lists disagree and their official pages could not be checked (2026-12-31).
const NUMBERS = ['911', '143'] as const

export function Hotlines({ t }: { t: T }) {
  return (
    <section data-tour="call" aria-labelledby="hotlines" className="card">
      <h2 id="hotlines" className="h2">
        {t('hot.title')}
      </h2>
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        {NUMBERS.map((number) => (
          <a
            key={number}
            href={`tel:${number}`}
            className={`flex flex-col gap-1.5 rounded-md p-3 transition-colors ${
              number === '911'
                ? 'bg-fg text-card dark:bg-[#f4f4f5] dark:text-[#09090b]'
                : 'border border-line bg-panel text-fg'
            }`}
          >
            <span className="flex items-center justify-between gap-2">
              <span className="title text-2xl tabular-nums">{number}</span>
              <Phone size={18} aria-hidden="true" />
            </span>
            <span className="text-xs leading-snug font-semibold sm:text-sm">{t(`hot.${number}`)}</span>
          </a>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted sm:text-sm">{t('hot.local')}</p>
    </section>
  )
}
