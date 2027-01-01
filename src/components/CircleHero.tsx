import type { ReactNode } from 'react'
import type { CircleMember } from '@/lib/circle'
import type { T } from '@/lib/i18n'
import { ageText } from '@/lib/time'
import { Neighbor } from './Drawings'

export const memberAnchor = (id: string) => `circle-member-${id}`

/** When someone last said how they are. An automatic location update is not news. */
const saidAt = (m: CircleMember) => m.statusAt ?? m.at

/** Everyone in the circle as a small street at night. Each house leads to that person's row. */
export function CircleHero({ members, now, quietAfter, t }: { members: CircleMember[]; now: number; quietAfter: number; t: T }) {
  const others = members.filter((m) => !m.isMe)
  const names = (list: CircleMember[]) => list.map((m) => m.name).join(', ')
  const help = others.filter((m) => m.status === 'need_assistance')
  const quiet = others.filter((m) => !m.status || now - saidAt(m) >= quietAfter)
  const headline = help.length
    ? t('circle.headHelp', { name: names(help) })
    : quiet.length
      ? t('circle.headQuiet', { name: names(quiet) })
      : t(others.length ? 'circle.headAll' : 'circle.headEmpty')
  const go = (id: string) => {
    const row = document.getElementById(memberAnchor(id))
    row?.scrollIntoView({ block: 'center' })
    row?.focus({ preventScroll: true })
  }
  return (
    <CircleSky>
      <h2 className="title text-[1.75rem] text-balance wrap-anywhere">{headline}</h2>
      {members.length > 0 && (
        <div className="lite:hidden">
          <ul className="mt-5 flex flex-wrap items-end justify-center gap-x-2 gap-y-4">
            {members.map((m) => (
              <li key={m.memberId} className="w-[4.75rem] sm:w-24">
                <button type="button" onClick={() => go(m.memberId)} className="block w-full rounded-md transition-transform duration-150 active:scale-[0.96]">
                  <span className="block aspect-[80/62] w-full border-b-2 border-[#8fa7bb]">
                    <Neighbor status={m.status ?? undefined} lit={!!m.status && now - saidAt(m) < quietAfter} />
                  </span>
                  <span className="block truncate pt-1.5 text-center text-sm font-semibold sm:text-base">{m.isMe ? t('circle.you') : m.name}</span>
                  <span className="sr-only">
                    , {t(m.status ? `safe.${m.status}` : 'circle.noStatus')}, {ageText(t, saidAt(m), now)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm leading-snug">{t('circle.legend')}</p>
        </div>
      )}
    </CircleSky>
  )
}

/** The night sky both circle screens open with. */
export function CircleSky({ children }: { children: ReactNode }) {
  return <div className="-mx-4 -mt-3 overflow-hidden bg-linear-to-b from-navy to-[#40607d] px-4 py-5 text-white md:mx-0 md:mt-0 md:rounded-lg md:px-6 lite:bg-none lite:bg-navy">{children}</div>
}

/** Shown before joining: one street close by, one house far away. */
export function CirclePreview() {
  return (
    <div className="relative -mx-4 mt-2 -mb-5 h-36 md:-mx-6 lite:hidden" aria-hidden="true">
      <div className="absolute inset-x-0 bottom-0 h-7 bg-[#22384f]" />
      <div className="absolute bottom-16 left-[8%] w-10 opacity-90">
        <Neighbor status="safe_home" lit />
      </div>
      <div className="absolute right-[6%] bottom-14 w-12 opacity-90">
        <Neighbor status="safe_elsewhere" lit />
      </div>
      <div className="absolute bottom-3 left-[17%] w-28">
        <Neighbor status="safe_home" lit />
      </div>
      <div className="absolute right-[17%] bottom-3 w-28">
        <Neighbor status="evacuation_center" lit />
      </div>
    </div>
  )
}
