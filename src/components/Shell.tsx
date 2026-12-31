'use client'
import { useEffect, useState, type ReactNode } from 'react'
import { useConnection } from '@/lib/connection'
import { useKeepForecast } from '@/lib/forecast-store'
import { htmlLang } from '@/lib/i18n'
import { useKeepReports } from '@/lib/report-store'
import { shouldOfferBisaya, useSettings } from '@/lib/settings'
import { Header } from './Header'
import { NavBar } from './NavBar'
import { SettingsPanel } from './SettingsPanel'

export function Shell({ children }: { children: ReactNode }) {
  const { settings, canSave, update, t, barangay } = useSettings()
  const [open, setOpen] = useState(false)
  const { lang, theme, lite, mode } = settings
  const { reachable } = useConnection()
  useKeepForecast(barangay, mode === 'live', reachable)
  useKeepReports(mode, reachable)

  useEffect(() => {
    const root = document.documentElement
    root.lang = htmlLang[lang]
    root.dataset.theme = theme
    root.toggleAttribute('data-lite', lite)
  }, [lang, theme, lite])

  return (
    <>
      <Header open={open} onToggle={() => setOpen(!open)} />
      {mode === 'demo' && (
        <p role="status" className="bg-alert-yellow px-4 py-2 text-center text-sm font-bold text-[#0b0b0c]">
          {t('demo.banner')}
        </p>
      )}
      {open && <SettingsPanel onClose={() => setOpen(false)} />}
      <NavBar />
      <main className="mx-auto flex max-w-3xl flex-col gap-5 px-4 pt-4 pb-28 md:pb-10">
        {!canSave && <p className="panel error">{t('settings.cannotSave')}</p>}
        {shouldOfferBisaya(settings) && (
          <section className="panel bg-panel">
            <h2 className="font-bold">{t('offer.title')}</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn btn-main" onClick={() => update({ lang: 'bisaya', bisayaOffered: true })}>
                {t('offer.yes')}
              </button>
              <button type="button" className="btn" onClick={() => update({ bisayaOffered: true })}>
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
