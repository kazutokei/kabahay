'use client'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useNow } from '@/lib/clock'
import { useReports } from '@/lib/report-store'
import { CATEGORIES, freshness, type Category, type Report } from '@/lib/reports'
import { useSettings } from '@/lib/settings'
import { BarangaySelect } from './BarangaySelect'
import { LocalOnly } from './LocalOnly'
import { ReportForm } from './ReportForm'
import { ReportRow } from './ReportRow'

export function ReportsView() {
  const { t } = useSettings()
  const { reports, votes, status } = useReports()
  const now = useNow()
  const [writing, setWriting] = useState(false)
  const [saved, setSaved] = useState(false)
  const [barangayId, setBarangayId] = useState('')
  const [category, setCategory] = useState<Category | ''>('')

  const shown = reports.filter((r) => (!barangayId || r.barangayId === barangayId) && (!category || r.category === category))
  const recent = shown.filter((r) => freshness(r, now) !== 'older')
  const older = shown.filter((r) => freshness(r, now) === 'older')
  const row = (r: Report) => <ReportRow key={r.id} r={r} mine={votes.get(r.id)} now={now} t={t} />

  const clearFilters = () => {
    setBarangayId('')
    setCategory('')
  }
  const done = (wasSaved: boolean) => {
    // A filter must not hide the report the person just wrote.
    if (wasSaved) clearFilters()
    setSaved(wasSaved)
    setWriting(false)
  }

  if (writing) return <ReportForm onDone={done} />
  return (
    <>
      <div className="bleed border-b border-line bg-card px-4 md:rounded-lg md:border">
        <fieldset>
          <legend className="sr-only">{t('filter.category')}</legend>
          <div className="flex flex-wrap justify-between gap-x-3 md:justify-start md:gap-x-8">
            {(['', ...CATEGORIES] as const).map((c) => (
              <label key={c} className="tab">
                <input type="radio" name="category" checked={category === c} onChange={() => setCategory(c)} />
                {t(c === '' ? 'filter.all' : c === 'water' ? 'report.waterTab' : `report.${c}`)}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <LocalOnly t={t} />
      <div className="md:w-80">
        <label htmlFor="filter-barangay" className="sr-only">
          {t('filter.barangay')}
        </label>
        <BarangaySelect id="filter-barangay" value={barangayId} onChange={setBarangayId} allLabel={`${t('filter.barangay')}: ${t('filter.all')}`} />
      </div>

      {status === 'blocked' && (
        <p role="alert" className="card error">
          {t('report.loadFailed')}
        </p>
      )}

      {saved && (
        <p ref={(el) => el?.focus()} tabIndex={-1} role="status" className="card font-semibold">
          {t('report.saved')}
        </p>
      )}

      {status === 'loading' && <p role="status">{t('app.loading')}</p>}
      {status === 'ready' && shown.length === 0 && (
        <div className="card">
          <p className="mb-3 font-semibold">{t('report.empty')}</p>
          <button
            type="button"
            className="btn btn-outline"
            onClick={clearFilters}
          >
            {t('filter.clear')}
          </button>
        </div>
      )}
      {recent.length > 0 && <div className="grid gap-x-8 md:grid-cols-2">{recent.map(row)}</div>}
      {older.length > 0 && (
        <details>
          <summary className="min-h-12 content-center font-bold">{t('report.older', { n: older.length })}</summary>
          <div className="grid gap-x-8 md:grid-cols-2">{older.map(row)}</div>
        </details>
      )}
      <button type="button" className="btn btn-main in-reach title text-lg" onClick={() => setWriting(true)}>
        <Plus size={20} aria-hidden="true" />
        {t('report.new')}
      </button>
    </>
  )
}
