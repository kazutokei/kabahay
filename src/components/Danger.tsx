import { Phone } from 'lucide-react'
import type { T } from '@/lib/i18n'

/** Shown wherever the water is deep enough to drown in. */
export function Danger({ t }: { t: T }) {
  return (
    <div className="mt-3 rounded-md border-2 border-call bg-call/5 p-3">
      <p className="mb-2 font-bold">{t('report.danger')}</p>
      <a href="tel:911" className="btn w-full bg-call font-bold text-white">
        <Phone size={18} aria-hidden="true" />
        {t('call.911')}
      </a>
    </div>
  )
}
