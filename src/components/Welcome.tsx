import { ArrowLeft, ChevronRight, CloudRain, ShieldAlert, Smartphone } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { useOfflineReady } from '@/lib/offline-ready'
import type { SceneLook } from '@/lib/home'
import type { Lang } from '@/lib/i18n'
import { LEGAL_VERSION, useSettings } from '@/lib/settings'
import { skyColors, skyGradient } from '@/lib/sky'
import { useSteps } from '@/lib/use-steps'
import { BarangaySelect } from './BarangaySelect'
import { Scene } from './Drawings'
import { Field } from './Field'
import { Lights } from './Lights'
import { Logo } from './Logo'
import { BRAND_LINE, BrandLine, MARK, NAME, Opening } from './Opening'
import { BAR_NAME, TopBar } from './TopBar'

export const LANGS: { value: Lang; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'taglish', label: 'Taglish' },
  { value: 'bisaya', label: 'Bisaya' },
]
/** What someone in the house says when you arrive. Always in its own language, so nobody has to read English to choose. */
const GREETING: Record<Lang, { words: string; code: string }> = {
  en: { words: 'Come in', code: 'en' },
  taglish: { words: 'Tuloy ka', code: 'fil' },
  bisaya: { words: 'Dayon', code: 'ceb' },
}
// A calm night, whatever the real weather is: nothing has been checked yet.
const NIGHT: SceneLook = { sky: 'clear', night: true, windy: false, water: false }
const SKY = skyColors(NIGHT)
const KNOW = [
  { key: 'setup.k1', Icon: ShieldAlert },
  { key: 'setup.k2', Icon: CloudRain },
  { key: 'setup.k3', Icon: Smartphone },
] as const
const STEPS = 3

/**
 * Arriving at a house at night. Someone greets you, you say where home is, and the lights come on as you answer.
 * Three taps and one choice, because a storm may already be here.
 */
export function Welcome() {
  const { settings, update, t } = useSettings()
  // Start saving the app for offline use while the person reads.
  useOfflineReady()
  const { step, next, back } = useSteps(true)
  const [opening, setOpening] = useState(
    () => step === 0 && !settings.lite && !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const opened = useCallback(() => setOpening(false), [])
  const [missing, setMissing] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const words = useRef<HTMLDivElement>(null)
  const moved = useRef(false)

  useEffect(() => {
    if (moved.current) heading.current?.focus({ preventScroll: true })
    moved.current = true
    window.scrollTo(0, 0)
  }, [step])

  const choose = (lang: Lang) => {
    update({ lang })
    next()
  }
  const placed = (e: FormEvent) => {
    e.preventDefault()
    if (settings.barangayChosen) return next()
    setMissing(true)
    document.getElementById('setup-place')?.focus()
  }
  const start = () => {
    // Someone can reach the last step with the browser's Forward button.
    if (!settings.barangayChosen) return back()
    // Leave the steps' history first. The guide opens Home, and doing both at once can lose one of them.
    let entered = false
    const enter = () => {
      if (entered) return
      entered = true
      update({ agreed: LEGAL_VERSION, bisayaOffered: true })
      window.scrollTo(0, 0)
    }
    window.addEventListener('popstate', enter, { once: true })
    setTimeout(enter, 500)
    window.history.go(-step)
  }
  const goBack = (
    <button type="button" className="btn btn-outline" onClick={back}>
      <ArrowLeft size={18} aria-hidden="true" />
      {t('legal.back')}
    </button>
  )

  return (
    <div className="flex min-h-svh flex-col" style={opening ? { backgroundColor: SKY.stops[0] } : undefined}>
      {/* Above the opening, and shown as the house appears. */}
      <div className={`relative z-50 ${opening ? 'opening-911 *:bg-transparent!' : ''}`}>
        <TopBar sky={settings.lite ? null : SKY} logo={step > 0} name={<span className={BAR_NAME}>{step > 0 && 'KaBahay'}</span>} />
      </div>
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col md:pt-4 md:pb-10">
        <div
          data-step={step}
          className="welcome relative isolate flex-1 overflow-hidden text-white md:rounded-t-lg lite:flex-none lite:bg-none! lite:bg-head"
          style={{ backgroundImage: skyGradient(SKY), '--sky': SKY.stops[0] } as CSSProperties}
        >
          <div className="hero-art absolute inset-x-0 bottom-0 -z-10">
            <Scene look={NIGHT} lights={step === 0 ? 'none' : step === 1 && !settings.barangayChosen ? 'home' : 'all'} />
          </div>
          <div className="hero-words px-4 pt-2 pb-7">
            <div ref={words} key={step} className={step ? 'enter' : opening ? 'opacity-0' : ''}>
              {step === 0 && <Logo size={76} className={MARK} />}
              <div data-welcome>
                {step === 0 ? (
                  <>
                    <BrandLine
                      name={
                        <h1 ref={heading} tabIndex={-1} className={`outline-none ${NAME}`}>
                          KaBahay
                        </h1>
                      }
                    />
                    <p lang="fil" className="sr-only">
                      {BRAND_LINE}
                    </p>
                    <p className="mt-2">{t('app.tagline')}</p>
                  </>
                ) : (
                  <h1 ref={heading} tabIndex={-1} className="title text-[2.125rem] text-balance outline-none">
                    {t(step === 1 ? 'setup.home' : 'setup.know')}
                  </h1>
                )}
                {step === 1 && <p className="mt-1 text-lg leading-snug font-medium">{t('setup.homeHelp')}</p>}
              </div>
            </div>
          </div>
        </div>

        <div key={step} className={`relative -mt-4 rounded-t-[16px] border-b border-line bg-card p-4 pb-6 md:rounded-b-lg md:border ${step ? 'enter' : opening ? 'opening-rise' : ''}`}>
          {step === 0 && (
            <fieldset>
              <legend className="mb-2.5 text-sm font-semibold text-muted">Language, wika, pinulongan</legend>
              <div className="grid gap-2.5">
                {LANGS.map(({ value, label }) => (
                  <button key={value} type="button" lang={GREETING[value].code} className="door" onClick={() => choose(value)}>
                    <span className="title text-2xl">{GREETING[value].words}</span>
                    <span className="ml-auto font-semibold text-muted">{label}</span>
                    <ChevronRight size={20} className="flex-none text-muted" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {step === 1 && (
            <form noValidate onSubmit={placed} className="grid gap-4">
              <Lights n={2} total={STEPS} t={t} />
              <div>
                <Field id="setup-place" label={t('setup.place')} error={missing ? t('setup.placeError') : undefined}>
                  <BarangaySelect
                    id="setup-place"
                    placement="up"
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
              <div className="flex flex-wrap gap-2.5">
                {goBack}
                <button type="submit" className="btn btn-main flex-auto text-lg">
                  {t('tour.next')}
                </button>
              </div>
            </form>
          )}

          {step === 2 && (
            <div className="grid gap-4">
              <Lights n={3} total={STEPS} t={t} />
              <ul className="grid gap-3 leading-snug">
                {KNOW.map(({ key, Icon }) => (
                  <li key={key} className="flex items-center gap-3">
                    <span className="grid size-11 flex-none place-items-center rounded-md bg-[#ffc24a] text-navy">
                      <Icon size={22} aria-hidden="true" />
                    </span>
                    {t(key)}
                  </li>
                ))}
              </ul>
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
              </div>
              <div className="flex flex-wrap gap-2.5">
                {goBack}
                <button type="button" className="btn btn-main flex-auto text-lg" onClick={start}>
                  {t('setup.start')}
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
      {/* Last, because it measures the logo above. */}
      {opening && <Opening to={words} sky={SKY.stops[0]} onDone={opened} />}
    </div>
  )
}
