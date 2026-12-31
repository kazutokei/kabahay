import type { T } from '@/lib/i18n'
import { FLOOD, likelySubsided, type Report } from '@/lib/reports'
import { ageText } from '@/lib/time'
import { Street } from './Drawings'

/** The deepest flood still being reported, from a list that is already recent and in one barangay. */
export const deepest = (list: Report[]) =>
  list.filter((r) => r.floodDepth && !likelySubsided(r)).sort((a, b) => FLOOD[b.floodDepth!].inches - FLOOD[a.floodDepth!].inches)[0] as Report | undefined

/** One barangay's street, with the water where the deepest report puts it. */
export function ReportsHero({ worst, place, now, ready, t }: { worst?: Report; place: string; now: number; ready: boolean; t: T }) {
  const depth = ready ? worst?.floodDepth : undefined
  return (
    <section className="bleed overflow-hidden bg-linear-to-b from-navy to-[#4b6d88] text-white md:grid md:grid-cols-2 md:items-center md:rounded-lg lite:bg-none lite:bg-navy lite:pb-4">
      <div className="px-4 pt-2 pb-1 md:px-6 md:py-5">
        <h2 className="title text-[1.875rem] text-balance">
          {!ready ? t('app.loading') : depth ? t('report.headFlood', { depth: t(`depth.${depth}`), place }) : t('report.headNone', { place })}
        </h2>
        {ready && (
          <p className="mt-1.5 leading-snug">
            {worst && depth ? (
              <>
                <strong>{t(`access.${FLOOD[depth].access}`)}.</strong> {worst.location}, {ageText(t, worst.createdAt, now)}
                {worst.origin !== 'mine' && ` (${t(worst.origin === 'live' ? 'report.live' : 'report.sample')})`}
              </>
            ) : (
              t('report.headNoneHelp')
            )}
          </p>
        )}
      </div>
      <div className="aspect-[360/180] w-full lite:hidden">
        <Street depth={depth} />
      </div>
    </section>
  )
}
