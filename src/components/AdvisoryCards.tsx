import { ChevronRight, CloudRain, RefreshCw, Wind } from 'lucide-react'
import type { ReactNode } from 'react'
import { DEMO_SIGNAL } from '@/lib/demo'
import type { T } from '@/lib/i18n'
import { estimateLevel, nextHours, type Forecast, type RainLevel } from '@/lib/weather'

const LEVEL: Record<RainLevel, string> = {
  none: 'bg-panel text-fg',
  yellow: 'bg-alert-yellow text-[#0b0b0c]',
  orange: 'bg-alert-orange text-[#0b0b0c]',
  red: 'bg-alert-red text-white',
}

interface TileProps {
  title: string
  value: string
  unit?: string
  detail?: string
  note?: string
  demoTag?: boolean
  tone: string
  Icon: typeof Wind
}

function Tile({ title, value, unit, detail, note, demoTag, tone, Icon }: TileProps) {
  return (
    <section aria-label={title} className={`flex min-w-0 flex-col p-4 ${tone}`}>
      <div className="flex items-center justify-between gap-1.5">
        <h2 className="label-xs">{title}</h2>
        {demoTag && <span className="rounded-[3px] border border-current/35 px-1.5 py-0.5 text-[10px] leading-none font-bold tracking-wider uppercase">DEMO</span>}
      </div>
      <div className="mt-2.5 flex min-h-12 items-baseline justify-between gap-2">
        <p className="tabular-nums">
          <span className={`title ${/\d/.test(value) ? 'text-4xl sm:text-5xl' : 'text-3xl sm:text-4xl'}`}>{value}</span>
          {unit && <span className="text-base font-bold"> {unit}</span>}
        </p>
        <Icon size={22} className="hidden flex-none self-center opacity-85 min-[380px]:block" aria-hidden="true" />
      </div>
      {detail && <p className="mt-1.5 text-sm font-semibold tabular-nums">{detail}</p>}
      {note && <p className="mt-auto pt-2.5 text-xs opacity-85">{note}</p>}
    </section>
  )
}

function RainTile({ forecast, level, now, title, note, demoTag, t }: { forecast: Forecast; level: RainLevel; now: number; title: string; note?: string; demoTag?: boolean; t: T }) {
  const heaviest = Math.round(Math.max(...nextHours(forecast, now, 3).map((h) => h.rainMm)) * 10) / 10
  const calm = level === 'none'
  return (
    <Tile
      title={title}
      value={calm ? String(heaviest) : t(`rain.${level}`)}
      unit={calm ? 'mm' : undefined}
      detail={calm ? t('rain.none') : t('rain.rate', { n: heaviest })}
      note={note}
      demoTag={demoTag}
      tone={LEVEL[level]}
      Icon={CloudRain}
    />
  )
}

interface AdviceItem {
  text: string
  Icon: typeof Wind
}

/** The two numbers that matter, side by side, then what to do about them. */
function Now({ tiles, advice }: { tiles: ReactNode; advice: AdviceItem[] }) {
  return (
    <div data-tour="now" className="overflow-hidden rounded-lg border border-line bg-card">
      <div className="grid grid-cols-2 gap-[2px] bg-card">{tiles}</div>
      <ul className="divide-y divide-line px-4">
        {advice.map(({ text, Icon }) => (
          <li key={text} className="flex items-start gap-3 py-3 text-[15px] leading-snug font-semibold">
            <Icon size={20} className="mt-0.5 flex-none text-brand" aria-hidden="true" />
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function NoForecast({ title, t, onRefresh, loading }: { title: string; t: T; onRefresh?: () => void; loading?: boolean }) {
  return (
    <section data-tour="now" aria-label={title} className="card">
      <h2 className="h2">{t('rain.unknown')}</h2>
      <p className="mt-1.5 text-sm text-muted">{t('rain.unknownHelp')}</p>
      {onRefresh && (
        <button type="button" className="btn mt-3 w-full sm:w-auto" disabled={loading} onClick={onRefresh}>
          <RefreshCw size={16} aria-hidden="true" />
          {loading ? t('app.loading') : t('wx.refresh')}
        </button>
      )}
    </section>
  )
}

export function DemoCards({ forecast, now, t }: { forecast: Forecast; now: number; t: T }) {
  const level = estimateLevel(forecast, now)
  if (!level) return <NoForecast title={t('rain.title')} t={t} />
  return (
    <Now
      tiles={
        <>
          <Tile
            title={t('wind.signal')}
            value={`#${DEMO_SIGNAL}`}
            detail={t('wind.speed', { n: Math.round(forecast.windKph) })}
            demoTag
            tone={LEVEL.orange}
            Icon={Wind}
          />
          <RainTile forecast={forecast} level={level} now={now} title={t('rain.title')} demoTag t={t} />
        </>
      }
      advice={[
        { text: t('wind.help3'), Icon: Wind },
        { text: t(`rain.help.${level}`), Icon: CloudRain },
      ]}
    />
  )
}

export function LiveCards({ forecast, now, t, onRefresh, loading }: { forecast: Forecast | null; now: number; t: T; onRefresh(): void; loading: boolean }) {
  const title = t('rain.estimateTitle')
  const level = forecast && estimateLevel(forecast, now)
  return (
    <>
      {forecast && level ? (
        <Now
          tiles={
            <>
              <RainTile forecast={forecast} level={level} now={now} title={title} note={t('rain.estimate')} t={t} />
              <Tile title={t('wind.title')} value={String(Math.round(forecast.windKph))} unit="km/h" tone={LEVEL.none} Icon={Wind} />
            </>
          }
          advice={[{ text: t(`rain.help.${level}`), Icon: CloudRain }]}
        />
      ) : (
        <NoForecast title={title} t={t} onRefresh={onRefresh} loading={loading} />
      )}
      <section className="card">
        <h2 className="h2">{t('wind.officialTitle')}</h2>
        <p className="mt-1 mb-3 text-sm text-muted">{t('wind.official')}</p>
        <a className="btn w-full sm:w-auto" href="https://www.pagasa.dost.gov.ph/tropical-cyclone/severe-weather-bulletin" target="_blank" rel="noreferrer">
          {t('wind.pagasa')}
          <ChevronRight size={18} aria-hidden="true" />
        </a>
      </section>
    </>
  )
}
