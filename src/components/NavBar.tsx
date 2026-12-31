import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSettings } from '@/lib/settings'

const TABS = [
  { href: '/', key: 'nav.home', icon: 'M-10 1L-2 -8L11 1M-7 -1V10H8V-1' },
  { href: '/shelters/', key: 'nav.shelters', icon: 'M-13 0Q0 -14 13 0M-9 -2V10M9 -2V10M-14 10H14' },
  { href: '/reports/', key: 'nav.reports', icon: 'M0 -10V8M-4 -6H0M-4 -1H0M-4 4H0M-13 10q3 -4 6.5 0t6.5 0t6.5 0t6.5 0' },
  { href: '/safe/', key: 'nav.safe', icon: 'M0 10C-15 0 -9 -10 0 -4C9 -10 15 0 0 10Z' },
] as const

/** During the guide, `only` is the one tab that can be used. */
export function NavBar({ only }: { only?: string }) {
  const { t } = useSettings()
  const path = usePathname().replace(/\/?$/, '/')
  return (
    <nav
      aria-label={t('nav.label')}
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-card pb-[env(safe-area-inset-bottom)] md:static md:border-t-0 md:border-b"
    >
      <div className="mx-auto grid max-w-5xl grid-cols-4 md:flex md:gap-1 md:px-4">
        {TABS.map(({ href, key, icon }) => {
          const active = path === href
          return (
            <Link
              key={href}
              href={href}
              data-tour={href}
              inert={only !== undefined && only !== href}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-h-16 flex-col items-center justify-center gap-0.5 text-center text-sm leading-tight transition-[color,transform] duration-150 active:scale-[0.96] md:min-h-13 md:flex-row md:gap-2 md:px-4 ${
                active
                  ? 'font-bold text-brand before:absolute before:inset-x-5 before:top-0 before:h-[3px] before:bg-brand md:before:inset-x-0 md:before:top-auto md:before:bottom-0'
                  : 'font-medium text-muted hover:text-fg'
              }`}
            >
              <svg width="30" height="26" viewBox="-15 -13 30 26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={icon} />
              </svg>
              {t(key)}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
