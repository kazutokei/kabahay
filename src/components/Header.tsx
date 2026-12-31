import { Settings as Gear } from 'lucide-react'
import { usePathname } from 'next/navigation'
import type { Key } from '@/lib/i18n'
import { useSettings } from '@/lib/settings'
import { skyColors } from '@/lib/sky'
import { useHome } from '@/lib/use-home'
import { Call911 } from './Call911'
import { Logo } from './Logo'

const TITLES: Record<string, Key> = {
  '/shelters/': 'nav.shelters',
  '/reports/': 'nav.reports',
  '/safe/': 'nav.safe',
  '/privacy/': 'legal.privacy',
  '/terms/': 'legal.terms',
}

/** Logo, where you are, settings and 911. The same on every screen. */
export function Header({ open, onSettings, onPlace }: { open: boolean; onSettings(): void; onPlace(): void }) {
  const { settings, t, barangay } = useSettings()
  const path = usePathname().replace(/\/?$/, '/')
  const home = useHome()
  // On Home the header is the top of the sky.
  const sky = path === '/' && !settings.lite ? skyColors(home.scene) : null
  const light = sky && !sky.dark
  const name = 'title head-text min-w-0 flex-1 text-left'
  return (
    <header className={light ? 'text-navy' : 'on-head bg-head text-white'} style={sky ? { backgroundColor: sky.stops[0] } : undefined}>
      <div className="mx-auto flex max-w-5xl items-center gap-[10px] px-[16px] py-[10px]">
        <Logo size={34} className="flex-none" />
        {TITLES[path] ? (
          <h1 className={name}>{t(TITLES[path])}</h1>
        ) : path === '/' ? (
          <button
            type="button"
            aria-label={`${barangay.name}, ${barangay.city}. ${t('place.change')}`}
            onClick={onPlace}
            className={`head-name min-h-[44px] rounded-md ${name}`}
          >
            {barangay.name}
          </button>
        ) : (
          <span className={name}>Silong</span>
        )}
        <button
          type="button"
          data-tour="settings"
          aria-label={t('settings.open')}
          aria-expanded={open}
          aria-controls={open ? 'settings' : undefined}
          onClick={onSettings}
          className="grid size-[44px] flex-none place-items-center rounded-md hover:bg-current/10"
        >
          <Gear size={22} aria-hidden="true" />
        </button>
        <Call911 />
      </div>
    </header>
  )
}
