'use client'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { useConnection } from '@/lib/connection'
import { useKeepForecast } from '@/lib/forecast-store'
import { htmlLang } from '@/lib/i18n'
import { useKeepReports } from '@/lib/report-store'
import { useOfflineReady } from '@/lib/offline-ready'
import { LEGAL_VERSION, shouldOfferBisaya, useSettings } from '@/lib/settings'
import { useSaveFailed } from '@/lib/storage-health'
import { Header } from './Header'
import { NavBar } from './NavBar'
import { SettingsPanel } from './SettingsPanel'
import { StatusLine } from './StatusLine'
import { isTab, Tour, TOUR } from './Tour'
import { Welcome } from './Welcome'

const never = () => () => {}

export function Shell({ children }: { children: ReactNode }) {
  const { settings, canSave, update, t, barangay } = useSettings()
  const saveFailed = useSaveFailed()
  const path = usePathname()
  const [openPath, setOpenPath] = useState<string | null>(null)
  const open = openPath === path
  const { lang, theme, lite, mode } = settings
  const [step, setStep] = useState(0)
  const agreed = settings.agreed === LEGAL_VERSION
  const reading = /^\/(privacy|terms)\b/.test(path)
  const touring = agreed && !settings.tourDone && !reading
  const endTour = useCallback(() => update({ tourDone: true }), [update])
  const { reachable } = useConnection()
  // False until saved settings are read, so nothing is requested for a default barangay or before agreement.
  const loaded = useSyncExternalStore(never, () => true, () => false)
  useKeepForecast(barangay, loaded && agreed && mode === 'live', reachable)
  useKeepReports(mode, reachable)
  // Start saving the app for offline use on whichever page opens first.
  useOfflineReady()

  useEffect(() => {
    const root = document.documentElement
    root.lang = htmlLang[lang]
    root.dataset.theme = theme
    root.toggleAttribute('data-lite', lite)
    root.removeAttribute('data-new')
  }, [lang, theme, lite])

  const changePlace = () => {
    setOpenPath(path)
    requestAnimationFrame(() => document.getElementById('settings-barangay')?.focus())
  }

  const replay = () => {
    setOpenPath(null)
    setStep(0)
    update({ tourDone: false })
  }

  if (!agreed && !reading) return <Welcome />
  if (!agreed) {
    return (
      <main className="px-4 pt-4 pb-10">
        <h1 className="title mx-auto max-w-2xl text-2xl">{t(path.startsWith('/privacy') ? 'legal.privacy' : 'legal.terms')}</h1>
        {children}
      </main>
    )
  }

  return (
    <>
      <div inert={touring} className="contents">
        {mode === 'demo' && (
          <div role="status" className="sticky top-0 z-20 border-b border-[#ca8a04] bg-alert-yellow text-[#0b0b0c]">
            <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-1 text-sm font-bold">
              <span>{t('demo.banner')}</span>
              <button
                type="button"
                onClick={() => update({ mode: 'live' })}
                className="min-h-11 shrink-0 rounded-md px-2.5 text-xs font-bold underline underline-offset-4"
              >
                {t('demo.off')}
              </button>
            </div>
          </div>
        )}
        <Header open={open} onSettings={() => setOpenPath(open ? null : path)} onPlace={changePlace} />
        <StatusLine />
        {open && <SettingsPanel onClose={() => setOpenPath(null)} onReplay={replay} />}
      </div>
      <NavBar only={touring ? (isTab(TOUR[step]) ? TOUR[step].target : '') : undefined} />
      {touring && <Tour step={step} onStep={setStep} onClose={endTour} />}
      <main inert={touring} className="mx-auto flex max-w-5xl flex-col gap-3 px-4 pt-4 pb-28 md:gap-4 md:pt-6 md:pb-12">
        {(!canSave || saveFailed) && <p role="alert" className="card error">{t('settings.cannotSave')}</p>}
        {shouldOfferBisaya(settings) && (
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
        )}
        {children}
      </main>
    </>
  )
}
