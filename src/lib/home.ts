import { isNight } from './time'
import { clockLooksWrong, estimateLevel, isStale, nextHours, rainLevel, type Forecast, type RainLevel } from './weather'

/** Where PAGASA's Signal #1 begins. The app never names a signal from it. */
export const STRONG_WIND_KPH = 39

export type Headline = 'loading' | 'unknown' | 'demo' | 'red' | 'orange' | 'yellow' | 'wind' | 'later' | 'doubt' | 'partial' | 'calm'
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

/** The one place that decides what Home says. The picture is drawn from the same answer, so they cannot disagree. */
export function homeState({ demo, loading, forecast, now }: { demo: boolean; loading: boolean; forecast: Forecast | null; now: number }): HomeState {
  const state = (headline: Headline, more: Partial<Omit<HomeState, 'scene'>> = {}): HomeState => {
    const sky = SKY[headline] ?? 'cloudy'
    const windy = !!more.level && !!forecast && forecast.windKph >= STRONG_WIND_KPH
    const night = now > 0 && isNight(now - (forecast?.clockOffset ?? 0))
    return { headline, notices: [], level: null, ...more, scene: { sky, night, windy, water: sky === 'rain' || sky === 'storm' } }
  }

  if (!now || (!demo && !forecast && loading)) return state('loading')
  if (demo) return state('demo', { level: 'red', second: 'rain' })
  const level = forecast && estimateLevel(forecast, now)
  if (!level) return state('unknown')

  const notices: HomeState['notices'] = []
  if (clockLooksWrong(forecast, now)) notices.push('clock')
  if (isStale(forecast, now)) notices.push('stale')
  const headline = pick(forecast, level, now, notices.length > 0)
  const second = level !== 'none' && forecast.windKph >= STRONG_WIND_KPH ? 'wind' : undefined
  return state(headline, { level, notices, ...(second && { second }) })
}
