import { Phone } from 'lucide-react'
import { useSettings } from '@/lib/settings'

/** Always in the same corner, on every screen. */
export function Call911() {
  const { t } = useSettings()
  return (
    <a
      href="tel:911"
      aria-label={t('call.911')}
      data-tour="call"
      className="title head-text inline-flex min-h-[44px] flex-none items-center gap-[6px] rounded-md bg-call px-[12px] text-white"
    >
      <Phone size={18} fill="currentColor" strokeWidth={0} aria-hidden="true" />
      911
    </a>
  )
}
