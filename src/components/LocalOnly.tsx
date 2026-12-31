import { ExternalLink, Info } from 'lucide-react'
import type { T } from '@/lib/i18n'

/** Reports are practice for now. Says so, and where a real one can go. */
export function LocalOnly({ t }: { t: T }) {
  return (
    <div className="flex gap-1.5 text-sm">
      <Info size={18} className="mt-px flex-none text-brand" aria-hidden="true" />
      <div>
        <p className="font-semibold">{t('report.local')}</p>
        <a className="link -my-1.5 gap-1.5" href="https://mapakalamidad.ph/" target="_blank" rel="noreferrer">
          {t('report.real')}
          <ExternalLink size={15} className="flex-none" aria-hidden="true" />
        </a>
      </div>
    </div>
  )
}
