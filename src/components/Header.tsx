import { Settings as Gear } from 'lucide-react'
import { usePathname } from 'next/navigation'
import type { Key } from '@/lib/i18n'
import { useSettings } from '@/lib/settings'
import { skyColors } from '@/lib/sky'
import { useHome } from '@/lib/use-home'
import { BAR_NAME, TopBar } from './TopBar'

const TITLES: Record<string, Key> = {
  '/shelters/': 'nav.shelters',
  '/reports/': 'nav.reports',
  '/safe/': 'nav.safe',
  '/privacy/': 'legal.privacy',
  '/terms/': 'legal.terms',
}

/** Where you are, settings and 911. The same on every screen. */
export function Header({ open, onSettings, onPlace }: { open: boolean; onSettings(): void; onPlace(): void }) {
  const { settings, t, barangay } = useSettings()
  const path = usePathname().replace(/\/?$/, '/')
  const home = useHome()
  const name = TITLES[path] ? (
    <h1 className={BAR_NAME}>{t(TITLES[path])}</h1>
  ) : path === '/' ? (
    <button
      type="button"
      aria-label={`${barangay.name}, ${barangay.city}. ${t('place.change')}`}
      onClick={onPlace}
      className={`head-name min-h-[44px] rounded-md ${BAR_NAME}`}
    >
      {barangay.name}
    </button>
  ) : (
    <span className={BAR_NAME}>KaBahay</span>
  )
  return (
    // On Home the bar is the top of the sky.
    <TopBar name={name} sky={path === '/' && !settings.lite ? skyColors(home.scene) : null}>
      <button
        type="button"
        data-tour="settings"
        aria-label={t('settings.open')}
        aria-expanded={open}
        aria-controls={open ? 'settings' : undefined}
        onClick={onSettings}
        className="grid size-[44px] flex-none place-items-center rounded-md transition-[background-color,transform] duration-150 hover:bg-current/10 active:scale-95"
      >
        <Gear size={20} className={`transition-transform duration-200 ${open ? 'rotate-45' : ''}`} aria-hidden="true" />
      </button>
    </TopBar>
  )
}
