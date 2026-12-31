import { Settings as Gear } from 'lucide-react'
import type { Lang } from '@/lib/i18n'
import { useSettings } from '@/lib/settings'
import { ConnectionBar } from './ConnectionBar'
import { Logo } from './Logo'
import { YeroEdge } from './YeroEdge'

const LANGS: [Lang, string][] = [['en', 'English'], ['taglish', 'Taglish'], ['bisaya', 'Bisaya']]

export function Header({ open, onToggle }: { open: boolean; onToggle(): void }) {
  const { settings, update, t } = useSettings()
  return (
    <header>
      <div className="on-head bg-head text-white">
        <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 pt-2">
          <Logo className="flex-none text-mark" />
          <span className="title text-xl">Silong</span>
          <select
            aria-label={t('settings.language')}
            value={settings.lang}
            onChange={(e) => update({ lang: e.target.value as Lang, bisayaOffered: true })}
            className="ml-auto min-h-11 rounded-md border border-white/60 bg-head px-2 text-base"
          >
            {LANGS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <button
            type="button"
            aria-label={t('settings.open')}
            aria-expanded={open}
            aria-controls="settings"
            onClick={onToggle}
            className="grid size-11 flex-none place-items-center rounded-md"
          >
            <Gear aria-hidden="true" />
          </button>
        </div>
        <ConnectionBar />
      </div>
      <YeroEdge tone="blue" />
    </header>
  )
}
