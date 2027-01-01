import type { CSSProperties } from 'react'
import type { Key, T } from '@/lib/i18n'
import type { HomeState } from '@/lib/home'
import { skyColors, skyGradient } from '@/lib/sky'
import { Scene } from './Drawings'
import { Notice } from './Notice'

/** The line under each headline. */
const HELP: Partial<Record<HomeState['headline'], Key>> = {
  unknown: 'rain.unknownHelp',
  demo: 'home.demo.help',
  red: 'rain.help.red',
  orange: 'rain.help.orange',
  yellow: 'rain.help.yellow',
  wind: 'home.wind.help',
  later: 'home.later.help',
  doubt: 'home.doubt.help',
  partial: 'home.partial.help',
  calm: 'home.calm.help',
}

/** One short message over one picture. */
export function HomeHero({ headline, notices, scene, t }: Pick<HomeState, 'headline' | 'notices' | 'scene'> & { t: T }) {
  const sky = skyColors(scene)
  const help = HELP[headline]
  return (
    <section
      data-demo={headline === 'demo' || undefined}
      className={`bleed hero relative isolate flex flex-col overflow-hidden md:rounded-lg lite:bg-none! lite:bg-head lite:text-white ${sky.dark ? 'text-white' : 'text-navy'}`}
      style={{ backgroundImage: skyGradient(sky), '--sky': sky.stops[0] } as CSSProperties}
    >
      <div className={`hero-art absolute inset-x-0 bottom-0 -z-10 ${notices.length ? 'opacity-45' : ''}`}>
        <Scene look={scene} />
      </div>
      <div className="hero-words px-4 pb-6 md:px-6 md:pt-6 short:pb-2 short:[--fade:8px]">
        <div data-tour="now" aria-live="polite" className="pt-2 short:pt-0">
          <h1 className="title text-[2.375rem] leading-[1.05] text-balance md:text-5xl">{t(`home.${headline}`)}</h1>
          {help && <p className="mt-2 max-w-[34ch] text-lg leading-snug font-medium">{t(help)}</p>}
        </div>
      </div>
      {notices.length > 0 && (
        <div className="grid gap-2 px-4 pb-3 md:px-6">
          {notices.map((n) => (
            <Notice key={n}>
              <p className="font-semibold">{t(`wx.${n}`)}</p>
            </Notice>
          ))}
        </div>
      )}
    </section>
  )
}
