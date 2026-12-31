import { Phone } from 'lucide-react'
import type { T } from '@/lib/i18n'

// Only numbers confirmed nationwide. Coast Guard and NDRRMC lines were left out because
// published lists disagree and their official pages could not be checked (2026-12-31).
const NUMBERS = ['911', '143'] as const

export function Hotlines({ t }: { t: T }) {
  return (
    <section aria-labelledby="hotlines">
      <h2 id="hotlines" className="place">
        {t('hot.title')}
      </h2>
      <div className="divide-y divide-line border-b border-line">
        {NUMBERS.map((number) => (
          <a key={number} href={`tel:${number}`} className="flex min-h-18 flex-wrap items-center gap-x-4 gap-y-1 py-2.5 transition-transform duration-150 active:scale-[0.99]">
            <span className="title min-w-16 flex-none text-[2rem] tabular-nums">{number}</span>
            <span className="min-w-0 flex-[1_1_8rem] leading-snug font-semibold">{t(`hot.${number}`)}</span>
            <span className={`grid size-12 flex-none place-items-center rounded-full text-white ${number === '911' ? 'bg-call' : 'bg-navy dark:bg-panel'}`}>
              <Phone size={20} aria-hidden="true" />
            </span>
          </a>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted">{t('hot.local')}</p>
    </section>
  )
}
