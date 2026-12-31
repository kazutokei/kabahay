import { CloudRain, ShieldAlert, Smartphone } from 'lucide-react'
import Link from 'next/link'
import { useState, type CSSProperties, type FormEvent } from 'react'
import { useOfflineReady } from '@/lib/offline-ready'
import type { SceneLook } from '@/lib/home'
import type { Lang } from '@/lib/i18n'
import { LEGAL_VERSION, useSettings } from '@/lib/settings'
import { skyColors, skyGradient } from '@/lib/sky'
import { BarangaySelect } from './BarangaySelect'
import { Chips } from './Chips'
import { Scene } from './Drawings'
import { Field } from './Field'
import { Logo } from './Logo'
import { BAR_NAME, TopBar } from './TopBar'

export const LANGS: { value: Lang; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'taglish', label: 'Taglish' },
  { value: 'bisaya', label: 'Bisaya' },
]
// A calm night with the light on, whatever the real weather is: nothing has been checked yet.
const NIGHT: SceneLook = { sky: 'clear', night: true, windy: false, water: false }
const SKY = skyColors(NIGHT)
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
      <TopBar sky={settings.lite ? null : SKY} name={<span className={BAR_NAME}>KaBahay</span>} />
      <main className="mx-auto max-w-lg px-4 pt-4 pb-10">
        <div
          className="bleed welcome relative isolate overflow-hidden text-white md:rounded-t-lg lite:bg-none! lite:bg-head"
          style={{ backgroundImage: skyGradient(SKY), '--sky': SKY.stops[0] } as CSSProperties}
        >
          <div className="hero-art absolute inset-x-0 bottom-0 -z-10">
            <Scene look={NIGHT} />
          </div>
          <div className="hero-words px-4 pt-2 pb-7">
            <Logo size={68} />
            <div data-welcome>
              <h1 className="title mt-2 text-[2.125rem] text-balance">{t('setup.title')}</h1>
              <p className="mt-1.5 text-lg font-medium">{t('app.tagline')}</p>
            </div>
          </div>
        </div>
        <form noValidate onSubmit={start} className="panel grid gap-5 md:mt-0 md:rounded-t-none">
          <div>
            <Chips<Lang> name="setup-lang" legend={t('settings.language')} options={LANGS} value={settings.lang} onChange={(lang) => update({ lang })} />
            <p className="mt-1.5 text-sm text-muted">{t('setup.langHelp')}</p>
          </div>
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
