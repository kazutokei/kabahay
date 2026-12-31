import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { CSSProperties } from 'react'
import { useSettings } from '@/lib/settings'
import { NavIcon } from './NavIcon'

const TABS = [
  { href: '/', key: 'nav.home', icon: 'hut' },
  { href: '/shelters/', key: 'nav.shelters', icon: 'center' },
  { href: '/reports/', key: 'nav.reports', icon: 'post' },
  { href: '/safe/', key: 'nav.safe', icon: 'person' },
] as const

/**
 * The top edge of the bar, with x = 0 in the middle of the open tab. The dip is an arc 5.5px outside the lamp
 * (radius 23, center 6px below the edge), and 12px corners that meet both the arc and the edge without a kink.
 */
const EDGE = 'M-800 .5H-40A12 12 0 0 1 -28.2 10.7A28.5 28.5 0 0 0 28.2 10.7A12 12 0 0 1 40 .5H800'

/** During the guide, `only` is the one tab that can be used. */
export function NavBar({ only }: { only?: string }) {
  const { t } = useSettings()
  const path = usePathname().replace(/\/?$/, '/')
  const open = TABS.findIndex((tab) => tab.href === path)
  return (
    <nav
      aria-label={t('nav.label')}
      style={{ '--open': open } as CSSProperties}
      className="fixed inset-x-0 bottom-0 z-10 pb-[env(safe-area-inset-bottom)] md:static md:border-b md:border-line md:bg-card"
    >
      {/* One lamp, as in the logo, moves to the open tab, and the bar dips to hold it. The page never shows through the dip. */}
      {open < 0 ? (
        <div className="absolute inset-0 border-t border-line bg-card md:hidden" />
      ) : (
        <div aria-hidden="true" className="pointer-events-none md:hidden">
          <div className="absolute inset-0 overflow-hidden bg-bg">
            <div className="nav-glide">
              <svg width="1" height="1" className="absolute top-0 left-[12.5%] overflow-visible">
                <path d={`${EDGE}V400H-800Z`} fill="var(--card)" />
                <path d={EDGE} fill="none" stroke="var(--line)" />
              </svg>
            </div>
          </div>
          <div className="nav-glide">
            {/* The clear border is drawn when a phone replaces all colors with its own. */}
            <span data-lamp className="absolute -top-[17px] left-[12.5%] -ml-[23px] size-[46px] rounded-full border border-transparent bg-[#ffc24a] bg-origin-border shadow-[0_0_0_5.5px_var(--bg)]" />
          </div>
        </div>
      )}
      <div className="relative mx-auto grid max-w-5xl grid-cols-4 md:flex md:gap-1 md:px-4">
        {TABS.map(({ href, key, icon }, i) => {
          const active = i === open
          return (
            <Link
              key={href}
              href={href}
              data-tour={href}
              inert={only !== undefined && only !== href}
              aria-current={active ? 'page' : undefined}
              className={`group relative flex min-h-16 flex-col items-center gap-0.5 pt-[10px] text-center text-sm leading-tight transition-colors duration-150 md:min-h-13 md:flex-row md:gap-2 md:px-4 md:pt-0 ${
                active
                  ? 'font-bold text-fg md:text-brand md:before:absolute md:before:inset-x-0 md:before:bottom-0 md:before:h-[3px] md:before:bg-brand'
                  : 'font-medium text-muted hover:text-fg'
              }`}
            >
              <span className={`nav-icon ${active ? 'is-open' : ''}`}>
                <NavIcon name={icon} open={active} />
              </span>
              {t(key)}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
