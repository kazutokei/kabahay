import { Droplets, Phone, TriangleAlert, Waves, Zap } from 'lucide-react'
import type { T } from '@/lib/i18n'
import { getBarangay, placeName } from '@/lib/places'
import { castVote, sendQueued } from '@/lib/report-store'
import { FLOOD, freshness, likelySubsided, type Category, type Report, type Vote } from '@/lib/reports'
import { ageText } from '@/lib/time'

const ICON: Record<Category, typeof Waves> = { flood: Waves, power: Zap, water: Droplets, road: TriangleAlert }

export function ReportCard({ r, mine, now, t }: { r: Report; mine?: Vote; now: number; t: T }) {
  const Icon = ICON[r.category]
  const faded = freshness(r, now) !== 'fresh'
  const button = (v: Vote) => (
    <button
      type="button"
      aria-pressed={mine === v}
      onClick={() => void castVote(r.id, v)}
      className="btn min-h-11 flex-1 border px-2 text-sm aria-pressed:bg-brand aria-pressed:text-on-brand"
    >
      {t(`report.${v}`)} <span className="tabular-nums">{r[v]}</span>
    </button>
  )
  return (
    <article className={`panel ${faded ? 'border-dashed bg-panel' : ''}`}>
      <div className="flex items-center gap-2 text-sm">
        <Icon size={18} aria-hidden="true" />
        <span className="font-bold">{t(`report.${r.category}`)}</span>
        <span className="text-muted">{ageText(t, r.createdAt, now)}</span>
        <span className="ml-auto rounded-md border border-field px-1.5 font-semibold">{t(r.origin === 'mine' ? 'report.mine' : 'report.sample')}</span>
      </div>
      {r.floodDepth && (
        <div className="mt-2">
          <p className="text-lg font-bold">
            {t(`depth.${r.floodDepth}`)} <span className="text-base font-normal text-muted">{t('depth.inches', { n: FLOOD[r.floodDepth].inches })}</span>
          </p>
          <p className="font-semibold">{t(`access.${FLOOD[r.floodDepth].access}`)}</p>
        </div>
      )}
      <p className="mt-2 break-words">{r.summary}</p>
      <p className="break-words text-muted">
        {r.location}, {placeName(getBarangay(r.barangayId))}
      </p>
      {likelySubsided(r) && <p className="mt-2 font-bold">{t('report.likely')}</p>}
      {r.floodDepth === 'chest' && (
        <div className="mt-3">
          <p className="mb-2 font-bold">{t('report.danger')}</p>
          <a href="tel:911" className="btn btn-call w-full">
            <Phone size={20} aria-hidden="true" />
            {t('call.911')}
          </a>
        </div>
      )}
      {r.origin === 'mine' && (
        <div className="mt-2 flex flex-wrap items-center gap-x-3 text-sm font-semibold">
          <span>{t(`report.${r.sync}`)}</span>
          {r.sync === 'queued' && (
            <button type="button" className="link" onClick={() => void sendQueued()}>
              {t('report.retry')}
            </button>
          )}
        </div>
      )}
      <div className="mt-3 flex gap-2">
        {button('still')}
        {button('subsided')}
      </div>
    </article>
  )
}
