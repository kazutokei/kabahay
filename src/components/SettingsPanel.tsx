import { X } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { eraseMyData, StillShared } from '@/lib/erase'
import type { Lang } from '@/lib/i18n'
import { BASE } from '@/lib/native'
import { useSettings, useTheme } from '@/lib/settings'
import { BarangayField } from './BarangayField'
import { Chips } from './Chips'
import { Disclosure } from './Disclosure'
import { Field } from './Field'
import { Toggle } from './Toggle'
import { TownPicker } from './TownPicker'
import { LANGS } from './Welcome'

export function SettingsPanel({ onClose, onReplay }: { onClose(): void; onReplay(): void }) {
  const { settings, update, t } = useSettings()
  const [theme, setTheme] = useTheme()
  const [deleting, setDeleting] = useState<'no' | 'asking' | 'failed' | 'shared'>('no')
  // A full reload, so nothing already read into memory survives.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  const erase = () => eraseMyData(deleting === 'shared').then(() => window.location.assign(`${BASE}/`), (e) => setDeleting(e instanceof StillShared ? 'shared' : 'failed'))
  return (
    <section id="settings" aria-label={t('settings.open')} className="border-b border-line bg-card">
      <div className="mx-auto max-w-5xl px-4 py-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="h2">{t('settings.open')}</h2>
          <button
            type="button"
            aria-label={t('settings.close')}
            onClick={onClose}
            className="-mr-2 grid size-11 place-items-center rounded-md text-muted transition-[background-color,color,transform] duration-150 hover:bg-panel hover:text-fg active:scale-95"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="grid items-start gap-x-6 gap-y-4 md:grid-cols-2">
          <Field id="settings-town" label={t('town.label')}>
            <TownPicker id="settings-town" value={settings.town} onChange={(town) => town !== settings.town && update({ town, townChosen: true, barangay: '' })} />
          </Field>
          <BarangayField id="settings-barangay" />
        </div>
        <div className="mt-4">
          <Chips<Lang> name="lang" legend={t('settings.language')} options={LANGS} value={settings.lang} onChange={(lang) => update({ lang, bisayaOffered: true })} />
        </div>
        <div className="mt-2 divide-y divide-line">
          <Toggle label={t('settings.lite')} help={t('settings.liteHelp')} on={settings.lite} onChange={(lite) => update({ lite })} />
          <Toggle
            label={t('settings.theme')}
            help={t('settings.themeHelp')}
            on={theme === 'dark'}
            onChange={(on) => setTheme(on ? 'dark' : 'light')}
          />
          <Toggle
            label={t('settings.mode')}
            help={t('settings.modeHelp')}
            on={settings.mode === 'demo'}
            onChange={(on) => update({ mode: on ? 'demo' : 'live' })}
          />
        </div>
        <div className="mt-2 border-t border-line pt-3">
          <button type="button" className="btn w-full sm:w-auto" onClick={onReplay}>
            {t('settings.replay')}
          </button>
          <div className="mt-1 flex flex-wrap gap-x-5">
            <Link href="/privacy/" className="link" onClick={onClose}>
              {t('legal.privacy')}
            </Link>
            <Link href="/terms/" className="link" onClick={onClose}>
              {t('legal.terms')}
            </Link>
            {deleting === 'no' && (
              <button type="button" className="link" onClick={() => setDeleting('asking')}>
                {t('settings.delete')}
              </button>
            )}
          </div>
          <Disclosure open={deleting !== 'no'}>
            <div role={deleting !== 'no' ? 'alert' : undefined} className="mt-2 rounded-md border border-line p-3">
              <p>{t(deleting === 'failed' ? 'settings.deleteFailed' : deleting === 'shared' ? 'settings.deleteShared' : 'settings.deleteHelp')}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className="btn btn-outline" onClick={() => setDeleting('no')}>
                  {t('report.cancel')}
                </button>
                {deleting !== 'failed' && (
                  <button type="button" className="btn bg-alert-red text-white" onClick={() => void erase()}>
                    {t(deleting === 'shared' ? 'settings.deletePhone' : 'settings.deleteYes')}
                  </button>
                )}
              </div>
            </div>
          </Disclosure>
        </div>
      </div>
    </section>
  )
}
