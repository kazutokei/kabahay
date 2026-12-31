import type { T } from '@/lib/i18n'
import { scrollOnShow } from '@/lib/on-show'
import { DEPTHS, FLOOD, type FloodDepth } from '@/lib/reports'
import { Danger } from './Danger'
import { Gauge } from './Drawings'
import { ACCESS_TEXT } from './ReportRow'

/** Deepest first, like the gauge beside it. Every row is the same size, so shallow depths are as easy to tap as deep ones. */
const ROWS = [...DEPTHS].reverse()

export function DepthPicker({ value, onChange, error, t }: { value?: FloodDepth; onChange(d: FloodDepth): void; error?: string; t: T }) {
  return (
    <>
      <fieldset aria-describedby="report-floodDepth-error">
        <legend className="sr-only">{t('report.depth')}</legend>
        <div className="bleed mt-0 flex items-stretch overflow-hidden bg-linear-to-b from-[#a9c3d3] to-[#dfe9ee] md:rounded-lg lite:bg-none">
          <div className="relative w-[168px] flex-none lite:hidden">
            <div className="absolute inset-0">
              <Gauge depth={value} />
            </div>
          </div>
          <div className="grid flex-1 auto-rows-fr pr-3 lite:px-4">
            {ROWS.map((d, i) => (
              <div key={d} className="min-h-[50px] py-0.5">
                <label className="depth">
                  <input type="radio" id={i ? undefined : 'report-floodDepth'} name="report-floodDepth" aria-label={t(`depth.${d}`)} checked={value === d} onChange={() => onChange(d)} />
                  {t(`depth.${d}`)}
                </label>
              </div>
            ))}
          </div>
        </div>
      </fieldset>
      <div role="status" className="min-h-16">
        {value && (
          <>
            <p className="title text-2xl">
              {t(`depth.${value}`)} <span className="font-body text-base font-medium text-muted">{t('depth.inches', { n: FLOOD[value].inches })}</span>
            </p>
            <p className={`mt-1 text-lg leading-snug font-semibold ${ACCESS_TEXT[FLOOD[value].access]}`}>{t(`access.${FLOOD[value].access}`)}</p>
          </>
        )}
      </div>
      {(value === 'chest' || value === 'waist') && (
        // Brought into view, because it may appear below the edge of a short screen.
        <div key={value} ref={scrollOnShow} className="scroll-mb-40">
          <Danger t={t} />
        </div>
      )}
      <p id="report-floodDepth-error" className="error">
        {error}
      </p>
    </>
  )
}
