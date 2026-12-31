import { MapPin, Phone } from 'lucide-react'
import type { T } from '@/lib/i18n'
import { getBarangay, placeName } from '@/lib/places'
import { castVote, sendQueued } from '@/lib/report-store'
import { FLOOD, freshness, likelySubsided, type Report, type Vote } from '@/lib/reports'
import { ageText } from '@/lib/time'
import { CATEGORY_ICON } from './categories'
import { DepthFigure } from './DepthFigure'

const ACCESS = { all: 'bg-panel text-fg', no_light: 'bg-alert-orange text-[#0b0b0c]', none: 'bg-alert-red text-white' }

export function ReportCard({ r, mine, now, t }: { r: Report; mine?: Vote; now: number; t: T }) {
  const Icon = CATEGORY_ICON[r.category]
  const faded = freshness(r, now) !== 'fresh'
  const button = (v: Vote) => (
    <button
      type="button"
      aria-pressed={mine === v}
      onClick={() => void castVote(r.id, v)}
      className="btn btn-outline min-h-11 flex-1 px-2.5 text-sm aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand"
    >
      {t(`report.${v}`)} <span className="tabular-nums opacity-85">{r[v]}</span>
    </button>
  )
  return (
    <article className={`card flex flex-col ${faded ? 'border-dashed border-field/70 bg-transparent' : ''}`}>
      <div className="flex gap-3">
        <div className="grid h-18 w-14 flex-none place-items-center self-start overflow-hidden rounded-md border border-line/70 bg-bg lite:hidden">
          {r.floodDepth ? <DepthFigure depth={r.floodDepth} className="h-16" /> : <Icon size={24} className="text-brand" aria-hidden="true" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
            <p className="text-muted">
              <span className="font-bold text-fg">{t(`report.${r.category}`)}</span> &middot; {ageText(t, r.createdAt, now)}
            </p>
            <span className="tag border border-line bg-transparent font-medium text-muted">
              {t(r.origin === 'mine' ? 'report.mine' : 'report.sample')}
            </span>
          </div>
          {r.floodDepth && (
            <>
              <h2 className="h2 mt-1">
                {t(`depth.${r.floodDepth}`)}{' '}
                <span className="text-xs font-normal text-muted tabular-nums sm:text-sm">{t('depth.inches', { n: FLOOD[r.floodDepth].inches })}</span>
              </h2>
              <p className={`tag mt-1.5 ${ACCESS[FLOOD[r.floodDepth].access]}`}>{t(`access.${FLOOD[r.floodDepth].access}`)}</p>
            </>
          )}
          <p className="mt-2 text-[15px] leading-snug break-words">{r.summary}</p>
          <p className="mt-1.5 flex gap-1.5 text-xs text-muted sm:text-sm">
            <MapPin size={15} className="mt-0.5 flex-none" aria-hidden="true" />
            <span className="min-w-0 break-words">
              {r.location}, {placeName(getBarangay(r.barangayId))}
            </span>
          </p>
        </div>
      </div>
      {likelySubsided(r) && <p className="mt-2.5 text-sm font-bold text-muted">{t('report.likely')}</p>}
      {r.floodDepth === 'chest' && (
        <div className="mt-3 rounded-md border border-alert-red/30 bg-alert-red/5 p-3">
          <p className="mb-2 text-sm font-bold">{t('report.danger')}</p>
          <a href="tel:911" className="btn btn-call w-full">
            <Phone size={18} aria-hidden="true" />
            {t('call.911')}
          </a>
        </div>
      )}
      {r.origin === 'mine' && (
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 text-sm font-semibold">
          <span>{t(`report.${r.sync}`)}</span>
          {r.sync === 'queued' && (
            <button type="button" className="link" onClick={() => void sendQueued()}>
              {t('report.retry')}
            </button>
          )}
        </div>
      )}
      <div className="mt-auto flex gap-2 pt-3">
        {button('still')}
        {button('subsided')}
      </div>
    </article>
  )
}
