'use client'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useNow } from '@/lib/clock'
import { distanceKm } from '@/lib/geo'
import { focusOnShow } from '@/lib/on-show'
import { BARANGAYS, getBarangay, placeName } from '@/lib/places'
import { useReports } from '@/lib/report-store'
import { CATEGORIES, freshness, type Category, type NewReport, type Report } from '@/lib/reports'
import { useSettings } from '@/lib/settings'
import { useSteps } from '@/lib/use-steps'
import { BarangaySelect } from './BarangaySelect'
import { LocalOnly } from './LocalOnly'
import { ReportForm } from './ReportForm'
import { ReportRow } from './ReportRow'
import { deepest, ReportsHero } from './ReportsHero'

export function ReportsView() {
  const { settings, t, barangay } = useSettings()
  const { step, next, back, finish } = useSteps()
  const [draft, setDraft] = useState<NewReport | null>(null)
  const { reports, votes, status } = useReports()
  const now = useNow()
  const [saved, setSaved] = useState(false)
  const [barangayId, setBarangayId] = useState('')
  const [category, setCategory] = useState<Category | ''>('')

  const shown = reports.filter((r) => (!barangayId || r.barangayId === barangayId) && (!category || r.category === category))
  const recent = shown.filter((r) => freshness(r, now) !== 'older')
  const older = shown.filter((r) => freshness(r, now) === 'older')
  const row = (r: Report, showPlace = false) => <ReportRow key={r.id} r={r} mine={votes.get(r.id)} now={now} showPlace={showPlace} t={t} />

  // What the person wrote comes first, then their own barangay, then the nearest ones.
  const here = getBarangay(barangayId || barangay.id)
  const worst = deepest(reports.filter((r) => r.barangayId === here.id && freshness(r, now) !== 'older'))
  const yours = recent.filter((r) => r.origin === 'mine')
  const places = [...BARANGAYS]
    .sort((a, b) => distanceKm(barangay, a) - distanceKm(barangay, b))
    .map((b) => ({ b, list: recent.filter((r) => r.barangayId === b.id && r.origin !== 'mine') }))
    .filter(({ list }) => list.length > 0)

  const clearFilters = () => {
    setBarangayId('')
    setCategory('')
  }
  const start = () => {
    setSaved(false)
    next()
  }
  const onSaved = () => {
    // A filter must not hide the report the person just wrote.
    clearFilters()
    setDraft(null)
    setSaved(true)
    finish()
  }

  if (step > 0) {
    const blank: NewReport = { barangayId: settings.barangayId, category: 'flood', location: '', summary: '' }
    return <ReportForm step={step} draft={draft ?? blank} onDraft={setDraft} onNext={next} onBack={back} onSaved={onSaved} />
  }
  return (
    <>
      {/* When the phone blocks saved data, an empty list proves nothing, so nothing is claimed. */}
      {status !== 'blocked' && <ReportsHero worst={worst} place={here.name} now={now} ready={status !== 'loading'} t={t} />}
      <div className={`-mx-4 ${status === 'blocked' ? '-mt-4' : '-mt-3'} border-b border-line bg-card px-4 md:mx-0 md:mt-0 md:rounded-lg md:border`}>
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
      {settings.mode === 'live' && reports.some((r) => r.origin === 'live') && (
        <p className="text-sm text-muted">{t('report.liveSource')}</p>
      )}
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
        <p ref={focusOnShow} tabIndex={-1} role="status" className="card font-semibold">
          {t('report.saved')}
        </p>
      )}

      {status === 'loading' && <p role="status">{t('app.loading')}</p>}
      {status === 'ready' && shown.length === 0 && (
        <div className="card">
          <p className="font-semibold">{t(reports.length ? 'report.empty' : 'report.none')}</p>
          {reports.length > 0 && (
            <button type="button" className="btn btn-outline mt-3" onClick={clearFilters}>
              {t('filter.clear')}
            </button>
          )}
        </div>
      )}
      {yours.length > 0 && (
        <section aria-labelledby="reports-yours">
          <h2 id="reports-yours" className="place">
            {t('report.yours')}
          </h2>
          <div className="grid gap-x-8 md:grid-cols-2">{yours.map((r) => row(r, true))}</div>
        </section>
      )}
      {places.map(({ b, list }) => (
        <section key={b.id} aria-labelledby={`reports-${b.id}`}>
          <h2 id={`reports-${b.id}`} className="place">
            {placeName(b)}
          </h2>
          <div className="grid gap-x-8 md:grid-cols-2">{list.map((r) => row(r))}</div>
        </section>
      ))}
      {older.length > 0 && (
        <details>
          <summary className="min-h-12 content-center font-bold">{t('report.older', { n: older.length })}</summary>
          <div className="grid gap-x-8 md:grid-cols-2">{older.map((r) => row(r, true))}</div>
        </details>
      )}
      <button type="button" className="btn btn-main in-reach title text-lg" onClick={start}>
        <Plus size={20} aria-hidden="true" />
        {t('report.new')}
      </button>
    </>
  )
}
