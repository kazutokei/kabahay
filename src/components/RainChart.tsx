import type { T } from '@/lib/i18n'
import { manilaHourName, manilaTime } from '@/lib/time'
import { FLOOD_MM, rainLevel, type Hour } from '@/lib/weather'

const BAR = { none: 'bg-[var(--water)]', yellow: 'bg-[#eab308]', orange: 'bg-alert-orange', red: 'bg-alert-red' }

/** Taller bar, heavier hour. No bar, no rain. The dashed line is where low areas may start to flood. */
export function RainChart({ hours, lite, t }: { hours: Hour[]; lite: boolean; t: T }) {
  const peak = hours.reduce((a, b) => (b.rainMm > a.rainMm ? b : a))
  const top = Math.max(FLOOD_MM * 2, peak.rainMm)
  const little = peak.rainMm < 1
  const height = (n: number) => `${(n / top) * 80}%` // leaves room above for the number
  const mm = (h: Hour) => Math.round(h.rainMm * 10) / 10
  const span = (h: Hour) => ({ from: manilaHourName(h.endsAt - 3_600_000), to: manilaHourName(h.endsAt) })
  const line = (h: Hour) => t('rain.hour', { ...span(h), n: mm(h) })
  return (
    <section aria-labelledby="rain-next">
      <h2 id="rain-next" className="font-bold">
        {t('rain.next12')}
      </h2>
      <p className="mt-0.5 text-sm text-muted tabular-nums">
        {mm(peak) === 0
          ? t('rain.dry')
          : little
            ? t('rain.little', { n: mm(peak) })
            : t('rain.summary', { n: mm(peak), from: manilaTime(peak.endsAt - 3_600_000), to: manilaTime(peak.endsAt) })}
      </p>
      {hours.length < 12 && <p className="text-sm font-semibold">{t('rain.ends', { time: manilaTime(hours[hours.length - 1].endsAt) })}</p>}
      {little ? null : lite ? (
        <ul className="mt-3 grid w-fit gap-y-1 tabular-nums">
          {hours.map((h) => (
            <li key={h.endsAt} className={`flex justify-between gap-8 ${h === peak ? 'font-bold text-fg' : 'text-muted'}`}>
              <span>{t('rain.span', span(h))}</span> <span>{mm(h)} mm</span>
            </li>
          ))}
        </ul>
      ) : (
        <>
          <div aria-hidden="true" className="mt-2">
            <div data-rain-bars className="relative flex h-28 items-end gap-0.5 border-b-2 border-field">
              {hours.map((h, i) => (
                <div key={h.endsAt} title={line(h)} className="relative h-full min-w-0 flex-1">
                  {mm(h) > 0 && <div data-bar className={`absolute inset-x-0 bottom-0 min-h-[3px] rounded-t ${BAR[rainLevel(h.rainMm)]}`} style={{ height: height(h.rainMm) }} />}
                  {h === peak && (
                    <span
                      className={`absolute pb-0.5 text-sm font-bold whitespace-nowrap tabular-nums ${i < 2 ? 'left-0' : i > hours.length - 3 ? 'right-0' : 'left-1/2 -translate-x-1/2'}`}
                      style={{ bottom: height(h.rainMm) }}
                    >
                      {mm(h)} mm
                    </span>
                  )}
                </div>
              ))}
              <div className="absolute inset-x-0 border-t-2 border-dashed border-fg" style={{ bottom: height(FLOOD_MM) }} />
            </div>
            <div className="mt-1.5 flex justify-between text-sm text-muted tabular-nums">
              <span>{t('rain.now')}</span>
              {hours.length > 8 && <span>{manilaTime(hours[Math.floor((hours.length - 1) / 2)].endsAt)}</span>}
              <span>{manilaTime(hours[hours.length - 1].endsAt)}</span>
            </div>
            <p className="mt-1.5 flex items-start gap-2 text-sm">
              <span className="mt-[0.6em] w-6 flex-none border-t-2 border-dashed border-fg" />
              {t('rain.line')}
            </p>
          </div>
          <ul className="sr-only">
            {hours.map((h) => (
              <li key={h.endsAt}>{line(h)}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
