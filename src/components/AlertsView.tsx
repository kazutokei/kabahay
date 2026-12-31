'use client'
import { useNow } from '@/lib/clock'
import { demoForecast } from '@/lib/demo'
import { refreshForecast, useForecast } from '@/lib/forecast-store'
import { useSettings } from '@/lib/settings'
import { ageText } from '@/lib/time'
import { clockLooksWrong, isStale, nextHours } from '@/lib/weather'
import { DemoCards, LiveCards } from './AdvisoryCards'
import { ConnectionBar } from './ConnectionBar'
import { Checklist } from './Checklist'
import { Hotlines } from './Hotlines'
import { Notice } from './Notice'
import { RainChart } from './RainChart'

export function AlertsView() {
  const { settings, t, barangay } = useSettings()
  const live = useForecast()
  const now = useNow()
  const demo = settings.mode === 'demo'
  const forecast = demo ? demoForecast(barangay.id, now) : live.barangayId === barangay.id ? live.forecast : null
  const hours = forecast ? nextHours(forecast, now) : []
  const waiting = !now || (!demo && !forecast && live.loading)
  const stale = !demo && !!forecast && isStale(forecast, now)
  const wrongClock = !demo && !!forecast && !waiting && clockLooksWrong(forecast, now)
  const refresh = () => void refreshForecast(barangay, true)

  return (
    <div className="grid items-start gap-3 md:grid-cols-[3fr_2fr] md:gap-4">
      <div className="grid min-w-0 gap-3 md:gap-4">
        <h1 className="title text-2xl">{t('nav.home')}</h1>
        <ConnectionBar />
        {wrongClock && (
          <Notice>
            <p className="font-semibold">{t('wx.clock')}</p>
          </Notice>
        )}
        {stale && (
          <Notice>
            <p className="font-semibold">{t('wx.stale')}</p>
          </Notice>
        )}
        {waiting ? (
          <p data-tour="now" role="status" className="card min-h-44 text-muted">
            {t('app.loading')}
          </p>
        ) : demo && forecast ? (
          <DemoCards forecast={forecast} now={now} t={t} />
        ) : (
          <LiveCards forecast={forecast} now={now} t={t} onRefresh={refresh} loading={live.loading} />
        )}
        {!waiting && hours.length > 0 && (
          <div className="card">
            <RainChart hours={hours} lite={settings.lite} t={t} />
            {!demo && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 border-t border-line pt-2 text-xs text-muted sm:text-sm">
                {forecast && <span>{t('wx.updated', { age: ageText(t, forecast.fetchedAt, now) })}</span>}
                <button type="button" className="link text-sm" disabled={live.loading} onClick={refresh}>
                  {live.loading ? t('app.loading') : t('wx.refresh')}
                </button>
                <a className="inline-flex min-h-11 items-center underline underline-offset-4" href="https://open-meteo.com/" target="_blank" rel="noreferrer">
                  {t('wx.credit')}
                </a>
              </div>
            )}
          </div>
        )}
        {!waiting && !demo && hours.length === 0 && (
          <p className="px-1 text-xs text-muted">
            <a className="inline-flex min-h-11 items-center underline underline-offset-4" href="https://open-meteo.com/" target="_blank" rel="noreferrer">
              {t('wx.credit')}
            </a>
          </p>
        )}
      </div>
      <div className="grid min-w-0 gap-3 md:gap-4">
        <Checklist t={t} />
        <Hotlines t={t} />
      </div>
    </div>
  )
}
