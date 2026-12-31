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

export function NavBar() {
  const { t } = useSettings()
  const path = usePathname().replace(/\/?$/, '/')
  return (
    <nav
      aria-label={t('nav.label')}
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-bg pb-[env(safe-area-inset-bottom)] md:static md:border-t-0 md:border-b"
    >
      <div className="mx-auto grid max-w-3xl grid-cols-4 gap-1 p-1.5">
        {TABS.map(({ href, key, Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={path === href ? 'page' : undefined}
            className="flex min-h-13 flex-col items-center justify-center gap-0.5 rounded-md text-[13px] font-semibold text-muted aria-[current]:bg-brand aria-[current]:text-on-brand md:flex-row md:gap-2 md:text-base"
          >
            <Icon size={22} aria-hidden="true" />
            {t(key)}
          </Link>
        ))}
      </div>
    </nav>
  )
}
