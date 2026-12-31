import { X } from 'lucide-react'
import { useSettings } from '@/lib/settings'
import { BarangaySelect } from './BarangaySelect'
import { Toggle } from './Toggle'

export function SettingsPanel({ onClose }: { onClose(): void }) {
  const { settings, update, t } = useSettings()
  return (
    <section id="settings" aria-label={t('settings.open')} className="border-b-2 border-line bg-card">
      <div className="mx-auto max-w-5xl px-4 py-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="h2">{t('settings.open')}</h2>
          <button
            type="button"
            aria-label={t('settings.close')}
            onClick={onClose}
            className="-mr-2 grid size-11 place-items-center rounded-md text-muted hover:bg-panel hover:text-fg"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <label htmlFor="settings-barangay" className="mb-1 block text-sm font-semibold">
          {t('settings.barangay')}
        </label>
        <BarangaySelect
          id="settings-barangay"
          value={settings.barangayId}
          onChange={(barangayId) => update({ barangayId, barangayChosen: true })}
        />
        <div className="mt-2 divide-y divide-line">
          <Toggle label={t('settings.lite')} help={t('settings.liteHelp')} on={settings.lite} onChange={(lite) => update({ lite })} />
          <Toggle
            label={t('settings.theme')}
            help={t('settings.themeHelp')}
            on={settings.theme === 'dark'}
            onChange={(on) => update({ theme: on ? 'dark' : 'light' })}
          />
          <Toggle
            label={t('settings.mode')}
            help={t('settings.modeHelp')}
            on={settings.mode === 'demo'}
            onChange={(on) => update({ mode: on ? 'demo' : 'live' })}
          />
        </div>
      </div>
    </section>
  )
}
