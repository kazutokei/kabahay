'use client'
import { ExternalLink, Plus } from 'lucide-react'
import { useState } from 'react'
import { useNow } from '@/lib/clock'
import { useReports } from '@/lib/report-store'
import { CATEGORIES, freshness, type Category, type Report } from '@/lib/reports'
import { useSettings } from '@/lib/settings'
import { BarangaySelect } from './BarangaySelect'
import { CATEGORY_ICON } from './categories'
import { Chips } from './Chips'
import { Notice } from './Notice'
import { ReportCard } from './ReportCard'
import { ReportForm } from './ReportForm'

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
  const card = (r: Report) => <ReportCard key={r.id} r={r} mine={votes.get(r.id)} now={now} t={t} />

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
      <Notice>
        <div className="flex flex-col gap-0.5 md:flex-row md:items-center md:justify-between md:gap-4">
          <p className="font-semibold">{t('report.local')}</p>
          <a
            className="inline-flex min-h-11 items-center gap-1.5 font-semibold underline underline-offset-4 md:-my-2"
            href="https://mapakalamidad.ph/"
            target="_blank"
            rel="noreferrer"
          >
            {t('report.real')}
            <ExternalLink size={15} className="flex-none" aria-hidden="true" />
          </a>
        </div>
      </Notice>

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

      <div className="card grid gap-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <button type="button" className="btn btn-main w-full md:order-2 md:w-auto md:px-5" onClick={() => setWriting(true)}>
            <Plus size={18} aria-hidden="true" />
            {t('report.new')}
          </button>
          <div className="md:order-1 md:w-72">
            <label htmlFor="filter-barangay" className="sr-only">
              {t('filter.barangay')}
            </label>
            <BarangaySelect id="filter-barangay" value={barangayId} onChange={setBarangayId} allLabel={`${t('filter.barangay')}: ${t('filter.all')}`} />
          </div>
        </div>
        <section aria-label={t('filter.title')}>
          <Chips<Category | ''>
            name="category"
            legend={t('filter.category')}
            hideLegend
            value={category}
            onChange={setCategory}
            options={[
              { value: '', label: t('filter.all') },
              ...CATEGORIES.map((c) => ({ value: c, label: t(`report.${c}`), Icon: CATEGORY_ICON[c] })),
            ]}
          />
        </section>
      </div>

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
      {recent.length > 0 && <div className="grid gap-3 md:grid-cols-2 md:gap-4">{recent.map(card)}</div>}
      {older.length > 0 && (
        <details className="card">
          <summary className="-m-4 flex min-h-12 items-center px-4 font-bold">{t('report.older', { n: older.length })}</summary>
          <div className="mt-4 grid gap-3 md:grid-cols-2 md:gap-4">{older.map(card)}</div>
        </details>
      )}
    </>
  )
}
