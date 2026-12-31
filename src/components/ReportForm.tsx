import { useState, type FormEvent } from 'react'
import { saveReport } from '@/lib/report-store'
import { CATEGORIES, DEPTHS, FLOOD, LIMITS, validateReport, type Category, type FloodDepth, type NewReport, type ReportErrors } from '@/lib/reports'
import { useSettings } from '@/lib/settings'
import { BarangaySelect } from './BarangaySelect'
import { Field } from './Field'

export function ReportForm({ onDone }: { onDone(): void }) {
  const { settings, t } = useSettings()
  const [report, setReport] = useState<NewReport>({ barangayId: settings.barangayId, category: 'flood', location: '', summary: '' })
  const [errors, setErrors] = useState<ReportErrors>({})
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const change = (patch: Partial<NewReport>) => setReport((r) => ({ ...r, ...patch }))
  const message = (field: keyof NewReport) => errors[field] && t(errors[field])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const found = validateReport(report)
    setErrors(found)
    setFailed(false)
    const first = Object.keys(found)[0]
    if (first) return document.getElementById(`report-${first}`)?.focus()
    setSaving(true)
    try {
      await saveReport(report)
      onDone()
    } catch {
      setFailed(true)
      setSaving(false)
    }
  }

  return (
    <form aria-label={t('report.new')} noValidate onSubmit={submit} className="panel grid gap-3">
      <h2 className="text-lg font-bold">{t('report.new')}</h2>
      <p>{t('report.privacy')}</p>
      <Field id="report-barangay" label={t('filter.barangay')}>
        <BarangaySelect id="report-barangay" value={report.barangayId} onChange={(barangayId) => change({ barangayId })} />
      </Field>
      <Field id="report-category" label={t('filter.category')}>
        <select id="report-category" className="field" value={report.category} onChange={(e) => change({ category: e.target.value as Category })}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {t(`report.${c}`)}
            </option>
          ))}
        </select>
      </Field>
      {report.category === 'flood' && (
        <Field id="report-floodDepth" label={t('report.depth')} error={message('floodDepth')}>
          <select
            id="report-floodDepth"
            className="field"
            aria-invalid={!!errors.floodDepth}
            aria-describedby="report-floodDepth-error"
            value={report.floodDepth ?? ''}
            onChange={(e) => change({ floodDepth: (e.target.value || undefined) as FloodDepth | undefined })}
          >
            <option value="" />
            {DEPTHS.map((d) => (
              <option key={d} value={d}>
                {t(`depth.${d}`)} ({t('depth.inches', { n: FLOOD[d].inches })})
              </option>
            ))}
          </select>
        </Field>
      )}
      <Field id="report-location" label={t('report.location')} error={message('location')}>
        <input
          id="report-location"
          className="field"
          maxLength={LIMITS.location}
          autoComplete="off"
          aria-invalid={!!errors.location}
          aria-describedby="report-location-error"
          value={report.location}
          onChange={(e) => change({ location: e.target.value })}
        />
      </Field>
      <Field id="report-summary" label={t('report.summary')} error={message('summary')}>
        <textarea
          id="report-summary"
          className="field py-2"
          rows={3}
          maxLength={LIMITS.summary}
          aria-invalid={!!errors.summary}
          aria-describedby="report-summary-error"
          value={report.summary}
          onChange={(e) => change({ summary: e.target.value })}
        />
      </Field>
      <p role="alert" className="error">
        {failed && t('report.saveFailed')}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn" onClick={onDone}>
          {t('report.cancel')}
        </button>
        <button type="submit" className="btn btn-main" disabled={saving}>
          {t('report.submit')}
        </button>
      </div>
    </form>
  )
}
