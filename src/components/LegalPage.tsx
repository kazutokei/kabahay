'use client'
import { ArrowLeft, Check, ChevronDown, Globe, House, Send, X, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { CSSProperties, MouseEvent, ReactNode } from 'react'
import type { Key } from '@/lib/i18n'
import type { SceneLook } from '@/lib/home'
import { useSettings } from '@/lib/settings'
import { skyColors, skyGradient } from '@/lib/sky'
import { Scene } from './Drawings'

// A quiet home for what stays in it, and a wet, windy night for what an app cannot stop.
const CALM: SceneLook = { sky: 'clear', night: true, windy: false, water: false }
const ROUGH: SceneLook = { sky: 'rain', night: true, windy: true, water: false }

interface Group {
  title: Key
  items: Key[]
  Icon: LucideIcon
}
const PAGES: Record<'privacy' | 'terms', { look: SceneLook; title: Key; line: Key; groups: Group[] }> = {
  privacy: {
    look: CALM,
    title: 'priv.title',
    line: 'priv.never',
    groups: [
      { title: 'priv.in', Icon: House, items: ['priv.in1', 'priv.in2', 'priv.in3', 'priv.in4'] },
      { title: 'priv.out', Icon: Send, items: ['priv.out1', 'priv.out2', 'priv.out3'] },
      { title: 'priv.auto', Icon: Globe, items: ['priv.auto1', 'priv.auto2'] },
    ],
  },
  terms: {
    look: ROUGH,
    title: 'term.title',
    line: 'term.line',
    groups: [
      { title: 'term.can', Icon: Check, items: ['term.can1', 'term.can2', 'term.can3'] },
      { title: 'term.cannot', Icon: X, items: ['term.no1', 'term.no2', 'term.no3'] },
    ],
  },
}

/** The short answer first, in the person's own language. The full text follows, one question at a time. */
export function LegalPage({ page, children }: { page: keyof typeof PAGES; children: ReactNode }) {
  const { t } = useSettings()
  const router = useRouter()
  const { look, title, line, groups } = PAGES[page]
  const sky = skyColors(look)
  // Back returns to the step someone was on during setup. If this page was opened directly, it goes Home.
  const back = (e: MouseEvent) => {
    const [first] = performance.getEntriesByType('navigation')
    if (!first || new URL(first.name).pathname === window.location.pathname) return
    e.preventDefault()
    router.back()
  }
  return (
    <div className="mx-auto w-full max-w-2xl">
      <section
        className="relative isolate -mx-4 -mt-4 overflow-hidden [--art:max(13rem,min(58vw,18rem))] md:[--art:23rem] text-white md:mx-0 md:mt-0 md:rounded-lg lite:bg-none! lite:bg-head"
        style={{ backgroundImage: skyGradient(sky), '--sky': sky.stops[0] } as CSSProperties}
      >
        <div className="hero-words px-4 pt-1 pb-6 md:px-6 md:pt-4">
          <Link href="/" onClick={back} className="link gap-1.5 text-white!">
            <ArrowLeft size={18} aria-hidden="true" />
            {t('legal.back')}
          </Link>
          <h2 className="title mt-1 text-[1.875rem] text-balance">{t(title)}</h2>
          <p className="mt-1.5 text-lg leading-snug font-medium">{t(line)}</p>
        </div>
        <div className="relative -z-10 h-(--art) lite:hidden">
          <Scene look={look} />
        </div>
      </section>

      <div className="grid gap-5 pt-5">
        {groups.map(({ title, Icon, items }) => (
          <section key={title}>
            <h3 className="place flex items-center gap-2.5">
              <Icon size={22} strokeWidth={2.5} className="flex-none text-brand" aria-hidden="true" />
              {t(title)}
            </h3>
            <ul>
              {items.map((item) => (
                <li key={item} className="border-b border-line py-2.5 pl-8 leading-snug">
                  {t(item)}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <article lang="en" className="legal mt-8">
        {children}
      </article>
      <p className="mt-4 text-sm text-muted">
        {t('legal.updated')}. {t('legal.english')}
      </p>
    </div>
  )
}

/** One question. Its short answer is always visible, and the full text opens under it. */
export function Part({ title, short, children }: { title: string; short: string; children: ReactNode }) {
  return (
    <details className="group border-b border-line">
      <summary className="grid min-h-16 list-none grid-cols-[1fr_auto] items-center gap-x-3 gap-y-0.5 py-3 [&::-webkit-details-marker]:hidden">
        <h2 className="text-lg leading-snug font-bold">{title}</h2>
        <span className="col-start-1 leading-snug text-muted">{short}</span>
        <ChevronDown size={20} className="col-start-2 row-span-2 row-start-1 text-muted transition-transform duration-200 group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  )
}
