'use client'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { getCircle, joinCircleConfig, setCircle } from '@/lib/circle'
import { parseCircleInvite, type CircleInvite } from '@/lib/circle-crypto'
import { useSettings } from '@/lib/settings'
import { CheckInForm } from './CheckInForm'
import { FamilyCircle } from './FamilyCircle'
import { TextPeople } from './TextPeople'

const TABS = ['send', 'people', 'circle'] as const
type Tab = (typeof TABS)[number]
const LABEL = { send: 'safe.tabSend', people: 'safe.tabPeople', circle: 'safe.tabCircle' } as const

export function SafeView() {
  const { t } = useSettings()
  const [tab, setTab] = useState<Tab>('send')
  const [otherInvite, setOtherInvite] = useState<CircleInvite | null>(null)
  const tabs = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const open = () => {
      const invite = parseCircleInvite(window.location.hash)
      if (!invite) return
      // The link holds the key, so it should not stay in the address bar.
      window.history.replaceState(window.history.state, '', window.location.pathname)
      const mine = getCircle()
      if (!mine) setCircle(joinCircleConfig(invite.circleId, invite.secretKey))
      else if (mine.circleId !== invite.circleId) setOtherInvite(invite)
      setTab('circle')
    }
    open()
    window.addEventListener('hashchange', open)
    return () => window.removeEventListener('hashchange', open)
  }, [])

  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const next = TABS[(TABS.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length]
    setTab(next)
    tabs.current?.querySelector<HTMLElement>(`#tab-${next}`)?.focus()
  }

  return (
    <>
      <div className="bleed border-b border-line bg-card px-4 md:mx-auto md:w-full md:max-w-2xl md:rounded-lg md:border">
        <div ref={tabs} role="tablist" aria-label={t('safe.title')} className="flex flex-wrap gap-x-5" onKeyDown={onKey}>
          {TABS.map((k) => {
            const active = tab === k
            return (
              <button
                key={k}
                id={`tab-${k}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={active ? 'safe-panel' : undefined}
                tabIndex={active ? 0 : -1}
                onClick={() => setTab(k)}
                className={`tab transition-[color,border-color,transform] duration-150 active:scale-[0.97] ${active ? 'border-brand font-bold text-fg' : 'hover:text-fg'}`}
              >
                {t(LABEL[k])}
              </button>
            )
          })}
        </div>
      </div>
      <div id="safe-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {tab === 'send' ? (
          <CheckInForm
            onCircle={() => {
              setTab('circle')
              // The line that was tapped is gone, so focus goes to where the person now is.
              tabs.current?.querySelector<HTMLElement>('#tab-circle')?.focus()
            }}
          />
        ) : tab === 'people' ? (
          <TextPeople />
        ) : (
          <FamilyCircle otherInvite={otherInvite} onInviteDone={() => setOtherInvite(null)} />
        )}
      </div>
    </>
  )
}
