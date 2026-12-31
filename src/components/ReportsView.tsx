'use client'
import { ExternalLink, Plus } from 'lucide-react'
import { useState } from 'react'
import { useNow } from '@/lib/clock'
import { useReports } from '@/lib/report-store'
import { CATEGORIES, freshness, type Category, type Report } from '@/lib/reports'
import { useSettings } from '@/lib/settings'
import { BarangaySelect } from './BarangaySelect'
import { PageTitle } from './PageTitle'
import { ReportCard } from './ReportCard'
import { ReportForm } from './ReportForm'

export function ReportsView() {
  const { t } = useSettings()
  const { reports, votes, status } = useReports()
  const now = useNow()
  const [writing, setWriting] = useState(false)
  const [barangayId, setBarangayId] = useState('')
  const [category, setCategory] = useState<Category | ''>('')

  const shown = reports.filter((r) => (!barangayId || r.barangayId === barangayId) && (!category || r.category === category))
  const recent = shown.filter((r) => freshness(r, now) !== 'older')
  const older = shown.filter((r) => freshness(r, now) === 'older')
  const card = (r: Report) => <ReportCard key={r.id} r={r} mine={votes.get(r.id)} now={now} t={t} />

  return (
    <>
      <div>
        <PageTitle k="report.title" />
        <p className="mt-2 font-semibold">{t('report.local')}</p>
        <a className="link gap-1.5" href="https://mapakalamidad.ph/" target="_blank" rel="noreferrer">
          {t('report.real')}
          <ExternalLink size={16} className="flex-none" aria-hidden="true" />
        </a>
      </div>

      {status === 'blocked' && (
        <p role="alert" className="panel error">
          {t('report.loadFailed')}
        </p>
      )}

      {writing ? (
        <ReportForm onDone={() => setWriting(false)} />
      ) : (
        <button type="button" className="btn btn-main" onClick={() => setWriting(true)}>
          <Plus size={20} aria-hidden="true" />
          {t('report.new')}
        </button>
      )}

      <section aria-label={t('filter.title')} className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="filter-barangay" className="mb-1 block font-semibold">
            {t('filter.barangay')}
          </label>
          <BarangaySelect id="filter-barangay" value={barangayId} onChange={setBarangayId} allLabel={t('filter.all')} />
        </div>
        <div>
          <label htmlFor="filter-category" className="mb-1 block font-semibold">
            {t('filter.category')}
          </label>
          <select id="filter-category" className="field" value={category} onChange={(e) => setCategory(e.target.value as Category | '')}>
            <option value="">{t('filter.all')}</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t(`report.${c}`)}
              </option>
            ))}
          </select>
        </div>
      </section>

      {status === 'loading' && <p role="status">{t('app.loading')}</p>}
      {status === 'ready' && shown.length === 0 && (
        <div className="panel">
          <p className="mb-3 font-semibold">{t('report.empty')}</p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setBarangayId('')
              setCategory('')
            }}
          >
            {t('filter.clear')}
          </button>
        </div>
      )}
      {recent.length > 0 && <div className="grid gap-3">{recent.map(card)}</div>}
      {older.length > 0 && (
        <details>
          <summary className="flex min-h-12 items-center font-bold">{t('report.older', { n: older.length })}</summary>
          <div className="mt-2 grid gap-3">{older.map(card)}</div>
        </details>
      )}
    </>
  )
}
