import type { T } from '@/lib/i18n'
import { getBarangay } from '@/lib/places'
import { castVote, sendQueued } from '@/lib/report-store'
import { FLOOD, freshness, likelySubsided, type Report, type Vote } from '@/lib/reports'
import { ageText } from '@/lib/time'
import { Danger } from './Danger'
import { FloodPerson, ProblemThumb } from './Drawings'

export const ACCESS_TEXT = {
  all: 'text-[#14754a] dark:text-[#6ee7b7]',
  no_light: 'text-[#9a4a00] dark:text-[#fdba74]',
  none: 'text-[#a81d25] dark:text-[#fca5a5]',
}

/** `showPlace` is for lists that are not already under a barangay's name. */
export function ReportRow({ r, mine, now, showPlace, t }: { r: Report; mine?: Vote; now: number; showPlace?: boolean; t: T }) {
  const flood = r.floodDepth && FLOOD[r.floodDepth]
  const button = (v: Vote) => (
    <button
      type="button"
      aria-pressed={mine === v}
      onClick={() => void castVote(r.id, v)}
      className="min-h-11 flex-1 px-2 text-sm font-semibold transition-colors duration-150 first:rounded-l-[9px] last:rounded-r-[9px] last:border-l last:border-line hover:bg-panel aria-pressed:bg-brand aria-pressed:text-on-brand"
    >
      {t(`report.${v}`)} <span className="tabular-nums">{r[v]}</span>
    </button>
  )
  return (
    <article className="flex flex-col border-b border-line py-4 last:border-b-0">
      <div className="flex gap-3.5">
        <div className={`h-24 w-18 flex-none overflow-hidden rounded-md bg-[#2b4963] lite:hidden ${freshness(r, now) === 'fresh' ? '' : 'opacity-60'}`}>
          {r.floodDepth ? <FloodPerson depth={r.floodDepth} /> : <ProblemThumb kind={r.category} />}
        </div>
        <div className="min-w-0 flex-1 leading-snug wrap-anywhere">
          <h3 className="title text-lg">{t(r.floodDepth ? `depth.${r.floodDepth}` : `report.${r.category}`)}</h3>
          {flood && <p className={`font-semibold ${ACCESS_TEXT[flood.access]}`}>{t(`access.${flood.access}`)}</p>}
          {r.summary && <p className="mt-0.5">{r.summary}</p>}
          <p className="mt-0.5 text-sm text-muted">
            {r.location}
            {showPlace && `, ${getBarangay(r.barangayId).name}`}. {ageText(t, r.createdAt, now)}.{' '}
            <span className="font-semibold">{t(r.origin === 'mine' ? 'report.mine' : r.origin === 'live' ? 'report.live' : 'report.sample')}</span>
          </p>
          {likelySubsided(r) && <p className="mt-0.5 font-bold">{t('report.likely')}</p>}
        </div>
      </div>
      {r.floodDepth === 'chest' && <Danger t={t} />}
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
      {r.origin !== 'live' && (
        <div className="mt-3 flex rounded-md border border-line bg-card">
          {button('still')}
          {button('subsided')}
        </div>
      )}
    </article>
  )
}
