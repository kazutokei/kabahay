import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import type { Key } from '@/lib/i18n'
import { useSettings } from '@/lib/settings'
import { Lights } from './Lights'
import { NavIcon } from './NavIcon'

interface Step {
  /** Matches a data-tour attribute. */
  target: string
  title: Key
  text?: Key
}
/** The tabs besides Home, each with what it is for. */
const ROOMS = [
  { icon: 'center', name: 'nav.shelters', text: 'tour.tabsShelters' },
  { icon: 'post', name: 'nav.reports', text: 'tour.tabsReports' },
  { icon: 'person', name: 'nav.safe', text: 'tour.tabsSafe' },
] as const
const TOUR: Step[] = [
  { target: 'now', title: 'tour.now', text: 'tour.nowText' },
  { target: 'conn', title: 'tour.conn', text: 'tour.connText' },
  { target: 'call', title: 'tour.call', text: 'tour.callText' },
  { target: 'tabs', title: 'tour.tabs' },
  { target: 'settings', title: 'tour.settings', text: 'tour.settingsText' },
]

const GAP = 12
const PAD = 6
interface Place {
  hole: { top: number; left: number; width: number; height: number } | null
  cardTop: number
}

/** Dims the page, leaves a hole around one real thing at a time, and explains it. */
export function Tour({ step, onStep, onClose }: { step: number; onStep(step: number): void; onClose(): void }) {
  const { t } = useSettings()
  const path = usePathname()
  const router = useRouter()
  const card = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const [place, setPlace] = useState<Place>({ hole: null, cardTop: 160 })
  const current = TOUR[step]
  const last = step === TOUR.length - 1

  // The first steps point at Home.
  const needsHome = !last && path !== '/'
  useEffect(() => {
    if (needsHome) router.push('/')
  }, [needsHome, router])

  // Follow the target: weather can load, the page can scroll and the phone can turn.
  useEffect(() => {
    let scrolled = false
    const follow = () => {
      const target = document.querySelector(`[data-tour="${current.target}"]`)
      const height = card.current?.offsetHeight ?? 0
      const lowest = window.innerHeight - height - GAP
      if (!target) return setPlace({ hole: null, cardTop: Math.max(GAP, lowest / 2) })
      let box = target.getBoundingClientRect()
      if (!scrolled || box.bottom < 0 || box.top > window.innerHeight) {
        scrolled = true
        target.scrollIntoView({ block: 'start' })
        box = target.getBoundingClientRect()
      }
      // The lamp stands above the tabs.
      const lamp = current.target === 'tabs' ? target.querySelector('[data-lamp]')?.getBoundingClientRect() : undefined
      const top = lamp?.height ? Math.min(lamp.top, box.top) : box.top
      const hole = { top: top - PAD, left: box.left - PAD, width: box.width + PAD * 2, height: box.bottom - top + PAD * 2 }
      const below = window.innerHeight - box.bottom >= box.top
      const cardTop = Math.max(GAP, below ? Math.min(hole.top + hole.height + GAP, lowest) : hole.top - GAP - height)
      setPlace((old) => (JSON.stringify(old) === JSON.stringify({ hole, cardTop }) ? old : { hole, cardTop }))
    }
    const frame = requestAnimationFrame(follow)
    const timer = setInterval(follow, 150)
    window.addEventListener('scroll', follow, { passive: true })
    window.addEventListener('resize', follow)
    return () => {
      cancelAnimationFrame(frame)
      clearInterval(timer)
      window.removeEventListener('scroll', follow)
      window.removeEventListener('resize', follow)
    }
  }, [current, path])

  useEffect(() => heading.current?.focus({ preventScroll: true }), [step])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  const finish = () => {
    onClose()
    if (path !== '/') router.push('/')
  }
  const { hole, cardTop } = place
  const dim = 'fixed z-40 bg-black/65'
  return (
    <>
      {hole ? (
        <>
          <div className={dim} style={{ top: 0, left: 0, right: 0, height: Math.max(0, hole.top) }} />
          <div className={dim} style={{ top: hole.top + hole.height, left: 0, right: 0, bottom: 0 }} />
          <div className={dim} style={{ top: hole.top, left: 0, width: Math.max(0, hole.left), height: hole.height }} />
          <div className={dim} style={{ top: hole.top, left: hole.left + hole.width, right: 0, height: hole.height }} />
          <div
            data-tour-ring
            className="fixed z-40 rounded-md shadow-[0_0_28px_6px_rgba(255,194,74,0.55)] outline-3 outline-[#ffc24a]"
            style={hole}
          />
        </>
      ) : (
        <div className={`${dim} inset-0`} />
      )}
      <div
        key={step}
        ref={card}
        role="dialog"
        aria-labelledby="tour-title"
        aria-describedby="tour-text"
        className="enter fixed inset-x-3 z-50 mx-auto max-w-sm rounded-lg border border-line bg-card p-4 shadow-[0_12px_32px_rgba(12,27,46,0.18)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.55)]"
        style={{ top: cardTop }}
      >
        <div className="flex items-center justify-between gap-3">
          <Lights n={step + 1} total={TOUR.length} t={t} />
          {!last && (
            <button type="button" className="link -my-2 text-sm" onClick={onClose}>
              {t('tour.skip')}
            </button>
          )}
        </div>
        <h2 id="tour-title" ref={heading} tabIndex={-1} className="title mt-1.5 text-2xl outline-none">
          {t(current.title)}
        </h2>
        <div id="tour-text" className="mt-1">
          {current.text ? (
            <p>{t(current.text)}</p>
          ) : (
            <ul className="mt-2 grid gap-3 leading-snug">
              {ROOMS.map((room) => (
                <li key={room.name} className="flex items-center gap-3">
                  <span className="grid size-11 flex-none place-items-center rounded-full bg-[#ffc24a] text-navy">
                    <NavIcon name={room.icon} open />
                  </span>
                  <span>
                    <strong className="block">{t(room.name)}</strong>
                    {t(room.text)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="mt-4 flex justify-end gap-2">
          {step > 0 && (
            <button type="button" className="btn btn-outline" onClick={() => onStep(step - 1)}>
              {t('tour.back')}
            </button>
          )}
          <button type="button" className="btn btn-main min-w-28" onClick={() => (last ? finish() : onStep(step + 1))}>
            {t(last ? 'tour.done' : 'tour.next')}
          </button>
        </div>
      </div>
    </>
  )
}
