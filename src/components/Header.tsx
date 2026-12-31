import { Settings as Gear } from 'lucide-react'
import { usePathname } from 'next/navigation'
import type { Key, Lang } from '@/lib/i18n'
import { useSettings } from '@/lib/settings'
import { ConnectionBar } from './ConnectionBar'
import { Logo } from './Logo'
import { PlaceBar } from './PlaceBar'
import { LANGS } from './Welcome'
import { YeroEdge } from './YeroEdge'

const TITLES: Record<string, Key> = {
  '/shelters/': 'shelter.title',
  '/reports/': 'report.title',
  '/safe/': 'safe.title',
  '/privacy/': 'legal.privacy',
  '/terms/': 'legal.terms',
}

/** The roof: brand, page title and connection status. Everything else on the page sits under it. */
export function Header({ open, onToggle }: { open: boolean; onToggle(): void }) {
  const { settings, update, t } = useSettings()
  const path = usePathname().replace(/\/?$/, '/')
  return (
    <header>
      <div className="on-head roof text-white">
        <div className="mx-auto max-w-5xl px-4 pt-2 pb-1">
          <div className="flex items-center gap-2">
            <Logo className="flex-none text-mark" />
            <span className="title text-xl tracking-tight">Silong</span>
            <select
              aria-label={t('settings.language')}
              value={settings.lang}
              onChange={(e) => update({ lang: e.target.value as Lang, bisayaOffered: true })}
              className="select on-head-select ml-auto min-h-11 rounded-md bg-transparent pl-2 text-sm font-semibold"
            >
              {LANGS.map(({ value, label }) => (
                <option key={value} value={value} className="bg-card text-fg">
                  {label}
                </option>
              ))}
            </select>
            <button
              type="button"
              data-tour="settings"
              aria-label={t('settings.open')}
              aria-expanded={open}
              aria-controls={open ? 'settings' : undefined}
              onClick={onToggle}
              className="-mr-2 grid size-11 flex-none place-items-center rounded-md hover:bg-white/10"
            >
              <Gear size={20} aria-hidden="true" />
            </button>
          </div>
          <div className="roof-body mt-2">
            {path === '/' && <PlaceBar />}
            {TITLES[path] && <h1 className="title text-[1.625rem] sm:text-[1.75rem]">{t(TITLES[path])}</h1>}
          </div>
          <ConnectionBar />
        </div>
      </div>
      <YeroEdge tone="blue" />
    </header>
  )
}
