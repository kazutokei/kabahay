import type { T } from '@/lib/i18n'
import { isNight, manilaTime } from '@/lib/time'
import { rainLevel, type Hour } from '@/lib/weather'

const BAR = { none: 'bg-[#6f9cc0]', yellow: 'bg-[#eab308]', orange: 'bg-alert-orange', red: 'bg-alert-red' }

/** Rain falls from the top: the longer the drop, the heavier the hour. Behind it, light hours are day and dark hours are night. */
export function RainChart({ hours, lite, t }: { hours: Hour[]; lite: boolean; t: T }) {
  const peak = hours.reduce((a, b) => (b.rainMm > a.rainMm ? b : a))
  const top = Math.max(10, peak.rainMm)
  const dry = peak.rainMm < 0.1
  const mm = (h: Hour) => Math.round(h.rainMm * 10) / 10
  const line = (h: Hour) => t('rain.hour', { time: manilaTime(h.endsAt), n: mm(h) })
  return (
    <section aria-labelledby="rain-next">
      <h2 id="rain-next" className="font-bold">
        {t('rain.next12')}
      </h2>
      <p className="mt-0.5 text-sm text-muted tabular-nums">{dry ? t('rain.dry') : t('rain.summary', { n: mm(peak), time: manilaTime(peak.endsAt) })}</p>
      {hours.length < 12 && <p className="text-sm font-semibold">{t('rain.ends', { time: manilaTime(hours[hours.length - 1].endsAt) })}</p>}
      {dry ? null : lite ? (
        <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm tabular-nums">
          {hours.map((h) => (
            <li key={h.endsAt} className={h === peak ? 'font-bold text-fg' : 'text-muted'}>
              {line(h)}
            </li>
          ))}
        </ul>
      ) : (
        <>
          <div aria-hidden="true" className="mt-2">
            <div className="isolate flex h-28 overflow-hidden rounded-md">
              {hours.map((h, i) => (
                <div key={h.endsAt} title={line(h)} className={`flex h-full min-w-0 flex-1 flex-col items-center gap-0.5 px-[3px] ${isNight(h.endsAt - 1) ? 'bg-[#16293f] text-white' : 'bg-[#cddfea] text-navy'}`}>
                  <div className={`w-full rounded-b-full ${BAR[rainLevel(h.rainMm)]}`} style={{ height: `${Math.max(3, (h.rainMm / top) * 76)}%` }} />
                  {h === peak && <span className={`relative z-10 rounded-sm bg-inherit px-0.5 text-sm font-bold whitespace-nowrap tabular-nums ${i < 2 ? 'self-start' : i > hours.length - 3 ? 'self-end' : ''}`}>{mm(h)} mm</span>}
                </div>
              ))}
            </div>
            <div className="mt-1.5 flex justify-between text-sm text-muted tabular-nums">
              <span>{t('rain.now')}</span>
              {hours.length > 8 && <span>{manilaTime(hours[Math.floor((hours.length - 1) / 2)].endsAt)}</span>}
              <span>{manilaTime(hours[hours.length - 1].endsAt)}</span>
            </div>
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
