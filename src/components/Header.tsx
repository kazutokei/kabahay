import { ChevronDown, MapPin, Settings as Gear } from 'lucide-react'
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
  const { settings, t, town, barangay } = useSettings()
  const path = usePathname().replace(/\/?$/, '/')
  const home = useHome()
  const name = TITLES[path] ? (
    <h1 className={BAR_NAME}>{t(TITLES[path])}</h1>
  ) : (
    <span className={`head-name ${BAR_NAME}`}>KaBahay</span>
  )
  const where = barangay ? `${barangay}, ${town.name}` : town.id
  const place = path === '/' && (
    <button
      type="button"
      aria-label={`${where}. ${t('place.change')}`}
      onClick={onPlace}
      className="head-name flex short:-my-2 min-h-11 max-w-full items-center gap-1.5 rounded-md text-left leading-tight font-medium"
    >
      <MapPin size={18} className="flex-none" aria-hidden="true" />
      <span className="min-w-0">{where}</span>
      <ChevronDown size={18} className="flex-none" aria-hidden="true" />
    </button>
  )
  return (
    // On Home the bar is the top of the sky.
    <TopBar name={name} logo={!TITLES[path]} below={place} sky={path === '/' && !settings.lite ? skyColors(home.scene) : null}>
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
