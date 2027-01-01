import type { TownSignal } from './signals'
import { isNight } from './time'
import { clockLooksWrong, estimateLevel, isStale, nextHours, rainLevel, type Forecast, type RainLevel } from './weather'

/** Where PAGASA's Signal #1 begins. The app never names a signal from it. */
export const STRONG_WIND_KPH = 39

export type Headline = 'loading' | 'unknown' | 'demo' | 'signal' | 'near' | 'red' | 'orange' | 'yellow' | 'wind' | 'later' | 'doubt' | 'partial' | 'calm'
export type Sky = 'clear' | 'cloudy' | 'rain' | 'storm'
export interface SceneLook {
  sky: Sky
  night: boolean
  windy: boolean
  /** Means "heavy rain", never a flood depth. */
  water: boolean
}
export interface HomeState {
  headline: Headline
  /** Advice that also applies but is not in the headline. */
  second?: 'rain' | 'wind'
  notices: ('clock' | 'stale')[]
  level: RainLevel | null
  scene: SceneLook
}

const SKY: Partial<Record<Headline, Sky>> = { demo: 'storm', red: 'storm', orange: 'rain', calm: 'clear' }

function pick(f: Forecast, level: RainLevel, now: number, doubtful: boolean): Headline {
  if (level !== 'none') return level
  if (f.windKph >= STRONG_WIND_KPH) return 'wind'
  const hours = nextHours(f, now)
  if (hours.some((h) => rainLevel(h.rainMm) !== 'none' || h.windKph >= STRONG_WIND_KPH)) return 'later'
  if (doubtful) return 'doubt'
  return hours.length < 12 ? 'partial' : 'calm'
}

/**
 * The one place that decides what Home says. The picture is drawn from the same answer, so they cannot disagree.
 * A signal from PAGASA comes before the forecast, which is only an estimate and may look calm before a storm.
 */
export function homeState({ demo, loading, forecast, now, signal }: {
  demo: boolean; loading: boolean; forecast: Forecast | null; now: number; signal?: TownSignal
}): HomeState {
  const raised = !demo && signal?.status === 'signal' ? signal.level : 0
  const near = signal?.status === 'unverified' && !!signal.near
  const state = (headline: Headline, more: Partial<Omit<HomeState, 'scene'>> = {}): HomeState => {
    const sky = raised >= 3 ? 'storm' : (SKY[headline === 'signal' ? (more.level as Headline) : headline] ?? 'cloudy')
    const windy = raised > 0 || (!!more.level && !!forecast && forecast.windKph >= STRONG_WIND_KPH)
    const night = now > 0 && isNight(now - (forecast?.clockOffset ?? 0))
    return { headline, notices: [], level: null, ...more, scene: { sky, night, windy, water: sky === 'rain' || sky === 'storm' } }
  }

  if (!now || (!demo && !forecast && loading && !raised)) return state('loading')
  if (demo) return state('demo', { level: 'red', second: 'rain' })
  const level = forecast && estimateLevel(forecast, now)
  if (!level) return state(raised ? 'signal' : near ? 'near' : 'unknown')

  const notices: HomeState['notices'] = []
  if (clockLooksWrong(forecast, now)) notices.push('clock')
  if (isStale(forecast, now)) notices.push('stale')
  if (raised) return state('signal', { level, notices, ...(level !== 'none' && { second: 'rain' }) })
  const picked = pick(forecast, level, now, notices.length > 0)
  const headline = near && level === 'none' && picked !== 'wind' ? 'near' : picked
  const second = level !== 'none' && forecast.windKph >= STRONG_WIND_KPH ? 'wind' : undefined
  return state(headline, { level, notices, ...(second && { second }) })
}
