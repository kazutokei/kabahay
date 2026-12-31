import { useSettings } from '@/lib/settings'
import { BarangaySelect } from './BarangaySelect'
import { Toggle } from './Toggle'

export function SettingsPanel({ onClose }: { onClose(): void }) {
  const { settings, update, t } = useSettings()
  return (
    <section id="settings" aria-label={t('settings.open')} className="border-b border-line bg-panel">
      <div className="mx-auto max-w-3xl px-4 py-4">
        <label htmlFor="settings-barangay" className="mb-1 block font-semibold">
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
        <button type="button" className="btn mt-3 w-full" onClick={onClose}>
          {t('settings.close')}
        </button>
      </div>
    </section>
  )
}
