import { Phone } from 'lucide-react'
import type { T } from '@/lib/i18n'

// Only numbers confirmed nationwide. Coast Guard and NDRRMC lines were left out because
// published lists disagree and their official pages could not be checked (2026-12-31).
const NUMBERS = ['911', '143'] as const

export function Hotlines({ t }: { t: T }) {
  return (
    <section aria-labelledby="hotlines">
      <h2 id="hotlines" className="mb-2 font-bold">
        {t('hot.title')}
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {NUMBERS.map((number) => (
          <a key={number} href={`tel:${number}`} className={`btn min-h-14 ${number === '911' ? 'btn-call' : ''}`}>
            <Phone size={20} aria-hidden="true" />
            <span className="text-xl">{number}</span>
            <span className="font-semibold">{t(`hot.${number}`)}</span>
          </a>
        ))}
      </div>
      <p className="mt-2 text-muted">{t('hot.local')}</p>
    </section>
  )
}
