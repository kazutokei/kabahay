import { ExternalLink } from 'lucide-react'
import { DEMO_SIGNAL } from '@/lib/demo'
import type { T } from '@/lib/i18n'
import { estimateLevel, nextHours, type Forecast, type RainLevel } from '@/lib/weather'

const LEVEL: Record<RainLevel, string> = {
  none: 'border border-line bg-panel text-fg',
  yellow: 'bg-alert-yellow text-[#0b0b0c]',
  orange: 'bg-alert-orange text-[#0b0b0c]',
  red: 'bg-alert-red text-white',
}

function RainCard({ forecast, now, title, note, t }: { forecast: Forecast; now: number; title: string; note?: string; t: T }) {
  const level = estimateLevel(forecast, now)
  if (!level) return <NoForecast title={title} t={t} />
  const heaviest = Math.max(...nextHours(forecast, now, 3).map((h) => h.rainMm))
  return (
    <section aria-label={title} className={`rounded-md p-4 ${LEVEL[level]}`}>
      <h2 className="font-bold">{title}</h2>
      <p className="title py-1 text-3xl">{t(`rain.${level}`)}</p>
      <p>{t('rain.rate', { n: Math.round(heaviest * 10) / 10 })}</p>
      <p className="mt-2">{t(`rain.help.${level}`)}</p>
      {note && <p className="mt-2 text-sm font-semibold">{note}</p>}
    </section>
  )
}

export function NoForecast({ title, t }: { title: string; t: T }) {
  return (
    <section aria-label={title} className="panel">
      <h2 className="text-lg font-bold">{t('rain.unknown')}</h2>
      <p className="mt-1">{t('rain.unknownHelp')}</p>
    </section>
  )
}

export function DemoCards({ forecast, now, t }: { forecast: Forecast; now: number; t: T }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <section aria-label={t('wind.signal')} className="rounded-md bg-alert-orange p-4 text-[#0b0b0c]">
        <h2 className="font-bold">{t('wind.signal')}</h2>
        <p className="title py-1 text-5xl">#{DEMO_SIGNAL}</p>
        <p>{t('wind.speed', { n: Math.round(forecast.windKph) })}</p>
        <p className="mt-2">{t('wind.help3')}</p>
      </section>
      <RainCard forecast={forecast} now={now} title={t('rain.title')} t={t} />
    </div>
  )
}

export function LiveCards({ forecast, now, t }: { forecast: Forecast | null; now: number; t: T }) {
  const title = t('rain.estimateTitle')
  return (
    <>
      {forecast ? (
        <RainCard forecast={forecast} now={now} title={title} note={t('rain.estimate')} t={t} />
      ) : (
        <NoForecast title={title} t={t} />
      )}
      <section className="panel">
        {forecast && <p className="mb-3 text-lg font-bold">{t('wind.speed', { n: Math.round(forecast.windKph) })}</p>}
        <h2 className="font-bold">{t('wind.officialTitle')}</h2>
        <p className="mt-1">{t('wind.official')}</p>
        <a className="link gap-1.5" href="https://www.pagasa.dost.gov.ph/tropical-cyclone/severe-weather-bulletin" target="_blank" rel="noreferrer">
          {t('wind.pagasa')}
          <ExternalLink size={16} aria-hidden="true" />
        </a>
      </section>
    </>
  )
}
