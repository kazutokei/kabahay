import type { T } from '@/lib/i18n'
import { manilaTime } from '@/lib/time'
import { rainLevel, type Hour } from '@/lib/weather'

const BAR = { none: 'bg-field', yellow: 'bg-[#eab308]', orange: 'bg-alert-orange', red: 'bg-alert-red' }

export function RainChart({ hours, lite, t }: { hours: Hour[]; lite: boolean; t: T }) {
  const peak = hours.reduce((a, b) => (b.rainMm > a.rainMm ? b : a))
  const top = Math.max(10, peak.rainMm)
  const dry = peak.rainMm < 0.1
  const line = (h: Hour) => t('rain.hour', { time: manilaTime(h.endsAt), n: Math.round(h.rainMm * 10) / 10 })
  return (
    <section aria-labelledby="rain-next">
      <h2 id="rain-next" className="font-bold">
        {t('rain.next12')}
      </h2>
      <p className="mb-2 text-muted">
        {dry ? t('rain.dry') : t('rain.summary', { n: Math.round(peak.rainMm * 10) / 10, time: manilaTime(peak.endsAt) })}
      </p>
      {dry ? null : lite ? (
        <ul className="grid grid-cols-2 gap-x-4">
          {hours.map((h) => (
            <li key={h.endsAt}>{line(h)}</li>
          ))}
        </ul>
      ) : (
        <div aria-hidden="true">
          <div className="flex h-20 items-end gap-1.5 border-b border-line">
            {hours.map((h) => (
              <div
                key={h.endsAt}
                title={line(h)}
                className={`flex-1 rounded-t-[3px] ${BAR[rainLevel(h.rainMm)]}`}
                style={{ height: `${Math.max(2, (h.rainMm / top) * 100)}%` }}
              />
            ))}
          </div>
          <div className="mt-1 flex justify-between text-sm text-muted">
            <span>{t('rain.now')}</span>
            <span>{manilaTime(hours[hours.length - 1].endsAt)}</span>
          </div>
        </div>
      )}
    </section>
  )
}
