import { CloudRain, Phone, ShieldAlert, Smartphone } from 'lucide-react'
import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { useOfflineReady } from '@/lib/offline-ready'
import type { Lang } from '@/lib/i18n'
import { LEGAL_VERSION, useSettings } from '@/lib/settings'
import { BarangaySelect } from './BarangaySelect'
import { Chips } from './Chips'
import { Field } from './Field'
import { Logo } from './Logo'
import { YeroEdge } from './YeroEdge'

export const LANGS: { value: Lang; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'taglish', label: 'Taglish' },
  { value: 'bisaya', label: 'Bisaya' },
]
const KNOW = [
  { key: 'setup.k1', Icon: ShieldAlert },
  { key: 'setup.k2', Icon: CloudRain },
  { key: 'setup.k3', Icon: Smartphone },
] as const

/** Shown until the person agrees. One short screen, because a storm may already be here. */
export function Welcome() {
  const { settings, update, t } = useSettings()
  // Start saving the app for offline use while the person reads.
  useOfflineReady()
  const [missing, setMissing] = useState(false)

  const start = (e: FormEvent) => {
    e.preventDefault()
    if (!settings.barangayChosen) {
      setMissing(true)
      return document.getElementById('setup-place')?.focus()
    }
    update({ agreed: LEGAL_VERSION, bisayaOffered: true })
    window.scrollTo(0, 0)
  }

  return (
    <>
      <header>
        <div className="on-head roof text-white">
          <div className="mx-auto max-w-lg px-4 pt-6 pb-4">
            <Logo size={44} className="text-mark" />
            <h1 className="title mt-2 text-[1.75rem]">{t('setup.title')}</h1>
            <p className="mt-1 text-white/90">{t('app.tagline')}</p>
          </div>
        </div>
        <YeroEdge tone="blue" />
      </header>
      <main className="mx-auto grid max-w-lg gap-4 px-4 pt-5 pb-10">
        <div className="flex items-center justify-between gap-3">
          <p className="font-semibold">{t('setup.urgent')}</p>
          <a href="tel:911" className="btn btn-call flex-none">
            <Phone size={18} aria-hidden="true" />
            {t('call.911')}
          </a>
        </div>
        <form noValidate onSubmit={start} className="card grid gap-5">
          <Chips<Lang> name="setup-lang" legend={t('settings.language')} options={LANGS} value={settings.lang} onChange={(lang) => update({ lang })} />
          <div>
            <Field id="setup-place" label={t('setup.place')} error={missing ? t('setup.placeError') : undefined}>
              <BarangaySelect
                id="setup-place"
                value={settings.barangayChosen ? settings.barangayId : ''}
                allLabel={t('place.choose')}
                onChange={(barangayId) => {
                  setMissing(false)
                  update(barangayId ? { barangayId, barangayChosen: true } : { barangayChosen: false })
                }}
              />
            </Field>
            <p className="mt-1 text-sm text-muted">{t('setup.placeHelp')}</p>
          </div>
          <section>
            <h2 className="font-semibold">{t('setup.know')}</h2>
            <ul className="mt-2 grid gap-2.5 text-[15px] leading-snug">
              {KNOW.map(({ key, Icon }) => (
                <li key={key} className="flex gap-2.5">
                  <Icon size={20} className="flex-none text-brand" aria-hidden="true" />
                  {t(key)}
                </li>
              ))}
            </ul>
          </section>
          <div className="border-t border-line pt-3">
            <p className="text-sm">{t('setup.agree')}</p>
            <div className="flex flex-wrap gap-x-5">
              <Link href="/terms/" className="link">
                {t('legal.terms')}
              </Link>
              <Link href="/privacy/" className="link">
                {t('legal.privacy')}
              </Link>
            </div>
            <button type="submit" className="btn btn-main mt-2 w-full">
              {t('setup.start')}
            </button>
          </div>
        </form>
      </main>
    </>
  )
}
