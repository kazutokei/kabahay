import { ChevronRight } from 'lucide-react'
import type { T } from '@/lib/i18n'
import type { TownSignal } from '@/lib/signals'
import { manilaDateTime } from '@/lib/time'

/** What PAGASA says for this town. `first` is the short form, right under a headline that already names the signal. */
export function OfficialSignal({ signal, place, first, t }: { signal: TownSignal; place: string; first?: boolean; t: T }) {
  const quiet = 'text-sm text-muted'
  return (
    <section aria-label={first ? t('wind.officialTitle') : undefined} className={first ? 'border-b border-line pb-3' : undefined}>
      {!first && <h2 className="place">{t('wind.officialTitle')}</h2>}
      <div className={first ? 'space-y-1' : 'mt-1.5 mb-3 space-y-1'}>
        {signal.status === 'signal' ? (
          <>
            <p className="font-semibold">
              {signal.cyclone}, {signal.bulletinNumber}
            </p>
            <p className={quiet}>{t('wind.issued', { time: manilaDateTime(signal.issuedAt) })}</p>
          </>
        ) : signal.status === 'none' ? (
          <>
            <p className="font-medium">{t('wind.signalNone', { place })}</p>
            <p className={quiet}>{t('wind.checked', { time: manilaDateTime(signal.checkedAt) })}</p>
          </>
        ) : (
          <p className={first ? 'leading-snug' : 'text-muted'}>{signal.near ? t('wind.near', { place }) : t('wind.official')}</p>
        )}
      </div>
      <a className={first ? 'link -mb-2 gap-1' : 'btn w-full sm:w-auto'} href={signal.sourceUrl} target="_blank" rel="noreferrer">
        {t('wind.pagasa')}
        <ChevronRight size={18} aria-hidden="true" />
      </a>
    </section>
  )
}
