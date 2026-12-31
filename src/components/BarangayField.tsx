import { BARANGAY_MAX, useSettings } from '@/lib/settings'
import { Field } from './Field'

/** Optional, and typed: only the person's own messages use it. */
export function BarangayField({ id }: { id: string }) {
  const { settings, update, t } = useSettings()
  return (
    <Field id={id} label={t('town.barangay')}>
      <input
        id={id}
        className="field"
        maxLength={BARANGAY_MAX}
        autoComplete="off"
        aria-describedby={`${id}-help`}
        value={settings.barangay}
        onChange={(e) => update({ barangay: e.target.value })}
      />
      <p id={`${id}-help`} className="mt-1 text-sm text-muted">
        {t('town.barangayHelp')}
      </p>
    </Field>
  )
}
