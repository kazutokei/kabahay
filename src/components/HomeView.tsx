'use client'
import { ChevronRight, RefreshCw, TriangleAlert } from 'lucide-react'
import { refreshForecast } from '@/lib/forecast-store'
import { placeName } from '@/lib/places'
import { useSettings } from '@/lib/settings'
import { matchSignalForBarangay, useSignals } from '@/lib/signals'
import { manilaDateTime } from '@/lib/time'
import { useHome } from '@/lib/use-home'
import { nextHours } from '@/lib/weather'
import { BisayaOffer } from './BisayaOffer'
import { Checklist } from './Checklist'
import { ConnectionBar } from './ConnectionBar'
import { Facts } from './Facts'
import { HomeHero } from './HomeHero'
import { Hotlines } from './Hotlines'
import { RainChart } from './RainChart'

export function HomeView() {
  const { settings, t, barangay } = useSettings()
  const { headline, notices, second, level, scene, forecast, now, demo, loading } = useHome()
  const signalsFeed = useSignals()
  const liveSignal = matchSignalForBarangay(now ? signalsFeed : null, barangay, now)
  const hours = forecast && now ? nextHours(forecast, now) : []
  const refresh = () => void refreshForecast(barangay, true)
  return (
    <>
      <div className="grid gap-x-4 md:grid-cols-[6fr_5fr]">
        <HomeHero headline={headline} notices={notices} scene={scene} t={t} />
        <div className="panel grid content-start gap-3">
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
          {headline === 'unknown' && (
            <button type="button" className="btn" disabled={loading} onClick={refresh}>
              <RefreshCw size={16} aria-hidden="true" />
              {t(loading ? 'app.loading' : 'wx.refresh')}
            </button>
          )}
          {hours.length > 0 && <RainChart hours={hours} lite={settings.lite} t={t} />}
          {!demo && (
            <div className="flex flex-wrap items-center justify-between gap-x-4 text-sm">
              {headline !== 'unknown' && (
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
          {!demo && (
            <section className="card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="h2">{t('wind.officialTitle')}</h2>
                {liveSignal.status === 'signal' && (
                  <span className="tag bg-alert-red text-white tabular-nums">{t('wind.signalActive', { level: liveSignal.level })}</span>
                )}
              </div>
              {liveSignal.status === 'signal' ? (
                <div className="mt-1.5 mb-3 space-y-1">
                  <p className="font-semibold">
                    {liveSignal.cyclone} &middot; {liveSignal.bulletinNumber}
                  </p>
                  <p className="text-sm text-muted">{t('wind.issued', { time: manilaDateTime(liveSignal.issuedAt) })}</p>
                </div>
              ) : liveSignal.status === 'none' ? (
                <div className="mt-1 mb-3 space-y-1">
                  <p className="font-medium">{t('wind.signalNone', { place: placeName(barangay) })}</p>
                  <p className="text-sm text-muted">{t('wind.checked', { time: manilaDateTime(liveSignal.checkedAt) })}</p>
                </div>
              ) : (
                <p className="mt-1 mb-3 text-muted">{t('wind.official')}</p>
              )}
              <a className="btn w-full sm:w-auto" href={liveSignal.sourceUrl} target="_blank" rel="noreferrer">
                {t('wind.pagasa')}
                <ChevronRight size={18} aria-hidden="true" />
              </a>
            </section>
          )}
        </div>
      </div>
    </>
  )
}
