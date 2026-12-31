import { Bell, CircleCheck, ClipboardList, House } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSettings } from '@/lib/settings'

const TABS = [
  { href: '/', key: 'nav.alerts', Icon: Bell },
  { href: '/shelters/', key: 'nav.shelters', Icon: House },
  { href: '/reports/', key: 'nav.reports', Icon: ClipboardList },
  { href: '/safe/', key: 'nav.safe', Icon: CircleCheck },
] as const

/** During the guide, `only` is the one tab that can be used. */
export function NavBar({ only }: { only?: string }) {
  const { t } = useSettings()
  const path = usePathname().replace(/\/?$/, '/')
  return (
    <nav
      aria-label={t('nav.label')}
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-card pb-[env(safe-area-inset-bottom)] md:static md:border-t-0 md:border-b md:border-line"
    >
      <div className="mx-auto grid max-w-5xl grid-cols-4 md:flex md:gap-1 md:px-4">
        {TABS.map(({ href, key, Icon }) => {
          const active = path === href
          return (
            <Link
              key={href}
              href={href}
              data-tour={href}
              inert={only !== undefined && only !== href}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-h-14 flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors md:min-h-12 md:flex-row md:gap-2 md:px-4 md:text-sm ${
                active
                  ? 'text-brand font-bold before:absolute before:inset-x-3 before:top-0 before:h-[3px] before:rounded-b-[2px] before:bg-brand md:before:inset-x-0 md:before:top-auto md:before:bottom-0 md:before:rounded-b-none md:before:rounded-t-[2px]'
                  : 'text-muted hover:text-fg'
              }`}
            >
              <span className={`grid h-7 w-11 place-items-center rounded-md md:size-auto md:bg-transparent ${active ? 'bg-panel' : ''}`}>
                <Icon size={20} aria-hidden="true" />
              </span>
              {t(key)}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
