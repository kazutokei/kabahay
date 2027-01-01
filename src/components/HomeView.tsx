'use client'
import { RefreshCw, TriangleAlert } from 'lucide-react'
import { refreshForecast } from '@/lib/forecast-store'
import { useSettings } from '@/lib/settings'
import { useHome } from '@/lib/use-home'
import { nextHours } from '@/lib/weather'
import { BisayaOffer } from './BisayaOffer'
import { Checklist } from './Checklist'
import { ConnectionBar } from './ConnectionBar'
import { Facts } from './Facts'
import { HomeHero } from './HomeHero'
import { Hotlines } from './Hotlines'
import { OfficialSignal } from './OfficialSignal'
import { RainChart } from './RainChart'

export function HomeView() {
  const { settings, t, town, place } = useSettings()
  const { headline, notices, second, level, scene, signal, forecast, now, demo, loading } = useHome()
  const alert = !demo && (signal.status === 'signal' || (signal.status === 'unverified' && !!signal.near))
  const noForecast = headline !== 'loading' && !demo && !level
  const hours = forecast && now ? nextHours(forecast, now) : []
  const refresh = () => void refreshForecast(town, true)
  return (
    <>
      <div className="grid gap-x-4 md:grid-cols-[6fr_5fr]">
        <HomeHero headline={headline} signal={signal} notices={notices} scene={scene} t={t} />
        <div className="panel grid content-start gap-3">
          {alert && <OfficialSignal first signal={signal} place={place} t={t} />}
          {second && (
            <p className="flex items-start gap-2 border-b border-line pb-3 leading-snug font-semibold">
              <TriangleAlert size={20} className="mt-0.5 flex-none text-[#c9252d] dark:text-[#fca5a5]" aria-hidden="true" />
              {t(second === 'wind' ? 'home.wind.help' : `rain.help.${level!}`)}
            </p>
          )}
          <Facts forecast={level && forecast} now={now} demo={demo} t={t} />
          {!demo && level && (
            <p className="text-sm leading-snug">
              <strong>{t('rain.estimate')}</strong>
              {level === 'none' && <>. {t('rain.help.none')}</>}
            </p>
          )}
          <div className="border-t border-line pt-2.5">
            <ConnectionBar />
          </div>
          {noForecast && (
            <button type="button" className="btn" disabled={loading} onClick={refresh}>
              <RefreshCw size={16} aria-hidden="true" />
              {t(loading ? 'app.loading' : 'wx.refresh')}
            </button>
          )}
          {hours.length > 0 && <RainChart hours={hours} lite={settings.lite} t={t} />}
          {!demo && (
            <div className="flex flex-wrap items-center justify-between gap-x-4 text-sm">
              {!noForecast && (
                <button type="button" className="link" disabled={loading} onClick={refresh}>
                  {t(loading ? 'app.loading' : 'wx.refresh')}
                </button>
              )}
              <a className="inline-flex min-h-11 items-center text-muted underline underline-offset-4" href="https://open-meteo.com/" target="_blank" rel="noreferrer">
                {t('wx.credit')}
              </a>
            </div>
          )}
        </div>
      </div>
      <BisayaOffer />
      <div className="grid items-start gap-3 md:grid-cols-2 md:gap-4">
        <Checklist t={t} />
        <div className="grid min-w-0 gap-3 md:gap-4">
          <Hotlines t={t} />
          {!demo && !alert && <OfficialSignal signal={signal} place={place} t={t} />}
        </div>
      </div>
    </>
  )
}
