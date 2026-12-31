'use client'
import { useNow } from '@/lib/clock'
import { demoForecast } from '@/lib/demo'
import { refreshForecast, useForecast } from '@/lib/forecast-store'
import { useSettings } from '@/lib/settings'
import { ageText } from '@/lib/time'
import { isStale, nextHours } from '@/lib/weather'
import { DemoCards, LiveCards } from './AdvisoryCards'
import { Checklist } from './Checklist'
import { Hotlines } from './Hotlines'
import { PlaceBar } from './PlaceBar'
import { RainChart } from './RainChart'

export function AlertsView() {
  const { settings, t, barangay } = useSettings()
  const live = useForecast()
  const now = useNow()
  const demo = settings.mode === 'demo'
  const forecast = demo ? demoForecast(barangay.id, now) : live.barangayId === barangay.id ? live.forecast : null
  const hours = forecast ? nextHours(forecast, now) : []
  const waiting = !now || (!demo && !forecast && live.loading)

  return (
    <>
      <PlaceBar />
      {waiting ? (
        <p role="status" className="panel">
          {t('app.loading')}
        </p>
      ) : demo && forecast ? (
        <DemoCards forecast={forecast} now={now} t={t} />
      ) : (
        <LiveCards forecast={forecast} now={now} t={t} />
      )}
      {!waiting && hours.length > 0 && <RainChart hours={hours} lite={settings.lite} t={t} />}
      {!waiting && !demo && (
        <div>
          {forecast && isStale(forecast, now) && <p className="error">{t('wx.stale')}</p>}
          <div className="flex flex-wrap items-center gap-x-4 text-muted">
            {forecast && <span>{t('wx.updated', { age: ageText(t, forecast.fetchedAt, now) })}</span>}
            <button type="button" className="link" disabled={live.loading} onClick={() => void refreshForecast(barangay, true)}>
              {live.loading ? t('app.loading') : t('wx.refresh')}
            </button>
            <a className="link" href="https://open-meteo.com/" target="_blank" rel="noreferrer">
              {t('wx.credit')}
            </a>
          </div>
        </div>
      )}
      <Checklist t={t} />
      <Hotlines t={t} />
    </>
  )
}
