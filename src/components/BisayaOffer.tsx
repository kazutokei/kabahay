import { shouldOfferBisaya, useSettings } from '@/lib/settings'

/** Asked once, in Cebuano-speaking areas. */
export function BisayaOffer() {
  const { settings, update, t } = useSettings()
  if (!shouldOfferBisaya(settings)) return null
  return (
    <section className="card">
      <h2 className="h2">{t('offer.title')}</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn btn-main" onClick={() => update({ lang: 'bisaya', bisayaOffered: true })}>
          {t('offer.yes')}
        </button>
        <button type="button" className="btn btn-outline" onClick={() => update({ bisayaOffered: true })}>
          {t('offer.no')}
        </button>
      </div>
    </section>
  )
}
