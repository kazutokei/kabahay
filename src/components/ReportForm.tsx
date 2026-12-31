import { ExternalLink, Phone } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { saveReport } from '@/lib/report-store'
import { CATEGORIES, DEPTHS, FLOOD, LIMITS, validateReport, type NewReport, type ReportErrors } from '@/lib/reports'
import { useSettings } from '@/lib/settings'
import { BarangaySelect } from './BarangaySelect'
import { CATEGORY_ICON } from './categories'
import { DepthFigure } from './DepthFigure'
import { Field } from './Field'
import { Notice } from './Notice'

const ACCESS = { all: 'bg-panel text-fg', no_light: 'bg-alert-orange text-[#0b0b0c]', none: 'bg-alert-red text-white' }

export function ReportForm({ onDone }: { onDone(saved: boolean): void }) {
  const { settings, t } = useSettings()
  const [report, setReport] = useState<NewReport>({ barangayId: settings.barangayId, category: 'flood', location: '', summary: '' })
  const [errors, setErrors] = useState<ReportErrors>({})
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const change = (patch: Partial<NewReport>) => {
    setReport((r) => ({ ...r, ...patch }))
    setErrors((prev) => {
      const next = { ...prev }
      for (const k of Object.keys(patch) as (keyof NewReport)[]) delete next[k]
      return next
    })
  }
  const message = (field: keyof NewReport) => errors[field] && t(errors[field])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const found = validateReport(report)
    setErrors(found)
    setFailed(false)
    const first = (['floodDepth', 'location', 'summary'] as const).find((k) => found[k])
    if (first) return document.getElementById(`report-${first}`)?.focus()
    setSaving(true)
    try {
      await saveReport(report)
      onDone(true)
    } catch {
      setFailed(true)
      setSaving(false)
    }
  }

  return (
    <form aria-label={t('report.new')} noValidate onSubmit={submit} className="card mx-auto grid w-full max-w-2xl gap-4">
      <div>
        <h2 className="h2 text-xl">{t('report.new')}</h2>
        <p className="mt-1 text-sm text-muted">{t('report.privacy')}</p>
      </div>
      <Notice>
        <p className="font-semibold">{t('report.local')}</p>
        <a
          className="inline-flex min-h-11 items-center gap-1.5 font-semibold underline underline-offset-4"
          href="https://mapakalamidad.ph/"
          target="_blank"
          rel="noreferrer"
        >
          {t('report.real')}
          <ExternalLink size={15} className="flex-none" aria-hidden="true" />
        </a>
      </Notice>
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold">{t('filter.category')}</legend>
        <div className="grid grid-cols-4 gap-2">
          {CATEGORIES.map((c) => {
            const Icon = CATEGORY_ICON[c]
            return (
              <label key={c} className="pick min-h-18 flex-col rounded-md p-2 text-center text-xs leading-tight sm:text-sm">
                <input type="radio" name="report-category" checked={report.category === c} onChange={() => change({ category: c })} />
                <Icon size={20} aria-hidden="true" />
                {t(`report.${c}`)}
              </label>
            )
          })}
        </div>
      </fieldset>
      {report.category === 'flood' && (
        <fieldset aria-describedby="report-floodDepth-error">
          <legend className="mb-1.5 text-sm font-semibold">{t('report.depth')}</legend>
          <div className="grid grid-cols-2 gap-2 min-[360px]:grid-cols-3 sm:grid-cols-4 lg:grid-cols-7">
            {DEPTHS.map((d, i) => (
              <label key={d} className="pick pick-soft h-full flex-col justify-start rounded-md p-2 text-center text-xs leading-tight">
                <input
                  type="radio"
                  id={i ? undefined : 'report-floodDepth'}
                  name="report-floodDepth"
                  checked={report.floodDepth === d}
                  onChange={() => change({ floodDepth: d })}
                />
                <DepthFigure depth={d} className="h-14" />
                <span>{t(`depth.${d}`)}</span>
                <span className="mt-auto text-[11px] font-normal text-muted tabular-nums">{FLOOD[d].inches}&Prime;</span>
              </label>
            ))}
          </div>
          <div aria-live="polite" className="mt-2.5">
            {report.floodDepth && (
              <p className={`inline-flex rounded-md px-3 py-1.5 text-sm font-bold tabular-nums ${ACCESS[FLOOD[report.floodDepth].access]}`}>
                {t(`access.${FLOOD[report.floodDepth].access}`)} ({t('depth.inches', { n: FLOOD[report.floodDepth].inches })})
              </p>
            )}
          </div>
          {(report.floodDepth === 'chest' || report.floodDepth === 'waist') && (
            <div className="mt-3 rounded-md border border-alert-red/30 bg-alert-red/5 p-3">
              <p className="mb-2 text-sm font-bold">{t('report.danger')}</p>
              <a href="tel:911" className="btn btn-call w-full sm:w-auto">
                <Phone size={18} aria-hidden="true" />
                {t('call.911')}
              </a>
            </div>
          )}
          <p id="report-floodDepth-error" className="error mt-1">
            {message('floodDepth')}
          </p>
        </fieldset>
      )}
      <Field id="report-barangay" label={t('filter.barangay')}>
        <BarangaySelect id="report-barangay" value={report.barangayId} onChange={(barangayId) => change({ barangayId })} />
      </Field>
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
      <p role="alert" className={failed ? 'error' : 'sr-only'}>
        {failed && t('report.saveFailed')}
      </p>
      <div className="grid grid-cols-2 gap-2 pt-1">
        <button type="button" className="btn btn-outline" onClick={() => onDone(false)}>
          {t('report.cancel')}
        </button>
        <button type="submit" className="btn btn-main" disabled={saving}>
          {t('report.submit')}
        </button>
      </div>
    </form>
  )
}
