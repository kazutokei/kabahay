import { ArrowLeft } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { saveReport } from '@/lib/report-store'
import { CATEGORIES, LIMITS, validateReport, type Category, type NewReport, type ReportErrors } from '@/lib/reports'
import { useSettings } from '@/lib/settings'
import { BarangaySelect } from './BarangaySelect'
import { CATEGORY_ICON } from './categories'
import { DepthPicker } from './DepthPicker'
import { Field } from './Field'
import { LocalOnly } from './LocalOnly'

const TITLE = { what: 'report.what', depth: 'report.depth', where: 'report.where' } as const
const stepsFor = (category: Category) => (category === 'flood' ? (['what', 'depth', 'where'] as const) : (['what', 'where'] as const))

interface Props {
  /** Counts from 1. The page keeps it, and what was typed, so the phone's Back button loses nothing. */
  step: number
  draft: NewReport
  onDraft(draft: NewReport): void
  onNext(): void
  onBack(): void
  onSaved(): void
}

/** One question at a time. */
export function ReportForm({ step, draft: report, onDraft, onNext, onBack, onSaved }: Props) {
  const { t } = useSettings()
  const [errors, setErrors] = useState<ReportErrors>({})
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const steps = stepsFor(report.category)
  const now = steps[Math.min(step, steps.length) - 1]

  useEffect(() => {
    window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }, [step])

  const change = (patch: Partial<NewReport>) => {
    onDraft({ ...report, ...patch })
    setErrors((prev) => {
      const next = { ...prev }
      for (const k of Object.keys(patch) as (keyof NewReport)[]) delete next[k]
      return next
    })
  }
  const message = (field: keyof NewReport) => errors[field] && t(errors[field])
  const stopAt = (found: ReportErrors, field: keyof NewReport) => {
    setErrors(found)
    document.getElementById(`report-${field}`)?.focus()
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const found = validateReport(report)
    if (now === 'depth') return found.floodDepth ? stopAt({ floodDepth: found.floodDepth }, 'floodDepth') : onNext()
    if (now !== 'where') return
    setFailed(false)
    const first = (['location', 'summary'] as const).find((k) => found[k])
    if (first) return stopAt(found, first)
    setSaving(true)
    try {
      await saveReport(report)
      onSaved()
    } catch {
      setFailed(true)
      setSaving(false)
    }
  }

  return (
    <form aria-label={t('report.new')} noValidate onSubmit={submit} className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <div>
        <button type="button" className="link -mt-2 gap-1.5" onClick={onBack}>
          <ArrowLeft size={18} aria-hidden="true" />
          {t('legal.back')}
        </button>
        <h2 ref={heading} tabIndex={-1} className="title text-[1.75rem] outline-none">
          {t(TITLE[now])}
        </h2>
      </div>

      {now === 'what' && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-3">
          {CATEGORIES.map((c) => {
            const Icon = CATEGORY_ICON[c]
            return (
              <button
                key={c}
                type="button"
                className="title flex min-h-36 flex-col items-center justify-center gap-3 rounded-lg border border-line bg-card p-3 text-xl transition-[background-color,border-color,transform] duration-150 hover:bg-panel active:scale-[0.98]"
                onClick={() => {
                  change({ category: c })
                  onNext()
                }}
              >
                <Icon size={44} strokeWidth={1.6} className="text-brand" aria-hidden="true" />
                {t(`report.${c}`)}
              </button>
            )
          })}
        </div>
      )}

      {now === 'depth' && (
        <>
          <DepthPicker value={report.floodDepth} onChange={(floodDepth) => change({ floodDepth })} error={message('floodDepth')} t={t} />
          <button type="submit" className="btn btn-main in-reach title text-lg">
            {t('tour.next')}
          </button>
        </>
      )}

      {now === 'where' && (
        <>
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
          <Field id="report-summary" label={t(report.category === 'flood' ? 'safe.note' : 'report.summary')} error={message('summary')}>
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
          <p className="text-sm">{t('report.privacy')}</p>
          <LocalOnly t={t} />
          <p role="alert" className={failed ? 'error' : 'sr-only'}>
            {failed && t('report.saveFailed')}
          </p>
          <button type="submit" className="btn btn-main in-reach title text-lg" disabled={saving}>
            {t('report.submit')}
          </button>
        </>
      )}
    </form>
  )
}
