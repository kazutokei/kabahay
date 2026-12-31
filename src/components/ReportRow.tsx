import type { T } from '@/lib/i18n'
import { getBarangay, placeName } from '@/lib/places'
import { castVote, sendQueued } from '@/lib/report-store'
import { FLOOD, freshness, likelySubsided, type Report, type Vote } from '@/lib/reports'
import { ageText } from '@/lib/time'
import { CATEGORY_ICON } from './categories'
import { Danger } from './Danger'
import { FloodPerson } from './Drawings'

export const ACCESS_TEXT = {
  all: 'text-[#14754a] dark:text-[#6ee7b7]',
  no_light: 'text-[#9a4a00] dark:text-[#fdba74]',
  none: 'text-[#a81d25] dark:text-[#fca5a5]',
}

export function ReportRow({ r, mine, now, t }: { r: Report; mine?: Vote; now: number; t: T }) {
  const Icon = CATEGORY_ICON[r.category]
  const flood = r.floodDepth && FLOOD[r.floodDepth]
  const button = (v: Vote) => (
    <button type="button" aria-pressed={mine === v} onClick={() => void castVote(r.id, v)} className="btn btn-outline flex-1 px-2.5 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand">
      <span>
        {t(`report.${v}`)} <span className="tabular-nums">{r[v]}</span>
      </span>
    </button>
  )
  return (
    <article className="flex flex-col border-b border-line py-4">
      <div className="flex gap-[16px]">
        <div
          className={`grid w-[96px] flex-none place-items-center self-start overflow-hidden rounded-md lite:hidden ${flood ? 'h-[128px] bg-[#c9d9e3]' : 'h-[96px] bg-panel'} ${freshness(r, now) === 'fresh' ? '' : 'opacity-60'}`}
        >
          {r.floodDepth ? <FloodPerson depth={r.floodDepth} /> : <Icon size={36} strokeWidth={1.75} className="text-brand" aria-hidden="true" />}
        </div>
        <div className="min-w-0 flex-1 wrap-anywhere">
          <div className="flex flex-wrap items-start justify-between gap-x-2">
            <h2 className="title text-xl">{t(r.floodDepth ? `depth.${r.floodDepth}` : `report.${r.category}`)}</h2>
            <span className="tag border border-line font-medium text-muted">
              {t(r.origin === 'mine' ? 'report.mine' : r.origin === 'live' ? 'report.live' : 'report.sample')}
            </span>
          </div>
          {flood && <p className={`mt-1 leading-snug font-semibold ${ACCESS_TEXT[flood.access]}`}>{t(`access.${flood.access}`)}</p>}
          {r.summary && <p className="mt-1 leading-snug">{r.summary}</p>}
          <p className="mt-1 text-sm leading-snug text-muted">
            {flood && <>{t('depth.inches', { n: flood.inches })} &middot; </>}
            {r.location}, {placeName(getBarangay(r.barangayId))} &middot; {ageText(t, r.createdAt, now)}
          </p>
          {likelySubsided(r) && <p className="mt-1 font-bold">{t('report.likely')}</p>}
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
        <div className="mt-auto flex flex-wrap gap-2.5 pt-3">
          {button('still')}
          {button('subsided')}
        </div>
      )}
    </article>
  )
}
