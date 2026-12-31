import { openDb } from './db'
import type { Town } from './places'
import { markSaveFailed } from './storage-health'
import { CLOCK_SLACK } from './time'

export type RainLevel = 'none' | 'yellow' | 'orange' | 'red'

export interface Hour {
  /** Rain is the total for the hour that ends here. */
  endsAt: number
  rainMm: number
  windKph: number
}
export interface Forecast {
  /** The town's id. The name is older than towns, and is the key on people's phones. */
  barangayId: string
  /** By this phone's clock. */
  fetchedAt: number
  /** How far this phone's clock was from the weather service's, when clearly wrong. */
  clockOffset?: number
  windKph: number
  hours: Hour[]
}

const HOUR = 3_600_000
// Open-Meteo's own time is rounded down to 15 minutes and may lag a little.
const CLOCK_ROUNDING = 30 * 60_000

/** Where PAGASA's yellow rainfall band begins: low areas may flood. */
export const FLOOD_MM = 7.5

/** PAGASA's hourly rainfall bands. */
export function rainLevel(mm: number): RainLevel {
  if (mm > 30) return 'red'
  if (mm > 15) return 'orange'
  return mm >= FLOOD_MM ? 'yellow' : 'none'
}

const isNumbers = (list: unknown): list is number[] => Array.isArray(list) && list.length > 0 && list.every(Number.isFinite)

/** Throws on anything incomplete: a gap must never read as "no rain". */
export function parseForecast(json: unknown, barangayId: string, now: number): Forecast {
  const { current, hourly } = (json ?? {}) as { current?: Record<string, unknown>; hourly?: Record<string, unknown> }
  const time = hourly?.time
  const rain = hourly?.precipitation
  const wind = hourly?.wind_speed_10m
  const windNow = current?.wind_speed_10m
  if (!isNumbers(time) || !isNumbers(rain) || !isNumbers(wind) || typeof windNow !== 'number') throw new Error('Incomplete forecast')
  if (rain.length !== time.length || wind.length !== time.length) throw new Error('Incomplete forecast')
  const offset = typeof current?.time === 'number' ? now - current.time * 1000 : 0
  const wrong = offset < -CLOCK_SLACK || offset > CLOCK_ROUNDING
  return {
    barangayId,
    fetchedAt: now,
    ...(wrong && { clockOffset: offset }),
    windKph: windNow,
    hours: time.map((seconds, i) => ({ endsAt: seconds * 1000, rainMm: rain[i], windKph: wind[i] })),
  }
}

export const nextHours = (f: Forecast, now: number, count = 12) =>
  f.hours.filter((h) => h.endsAt > now - (f.clockOffset ?? 0)).slice(0, count)

/** Highest band in the next 3 hours, or null when we do not know all three. */
export function estimateLevel(f: Forecast, now: number): RainLevel | null {
  const hours = nextHours(f, now, 3)
  return hours.length === 3 ? rainLevel(Math.max(...hours.map((h) => h.rainMm))) : null
}

export const clockLooksWrong = (f: Forecast, now: number) => !!f.clockOffset || f.fetchedAt - now > CLOCK_SLACK

export const isStale = (f: Forecast, now: number) => now - f.fetchedAt > 6 * HOUR

function forecastUrl({ lat, lng }: Town) {
  const query = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lng),
    current: 'wind_speed_10m',
    hourly: 'precipitation,wind_speed_10m',
    forecast_days: '3',
    timeformat: 'unixtime',
  })
  return `https://api.open-meteo.com/v1/forecast?${query}`
}

export const savedForecast = (barangayId: string): Promise<Forecast | undefined> =>
  openDb()
    .then((db) => db.get('forecasts', barangayId))
    .catch(() => undefined)

export interface Loaded {
  forecast: Forecast | null
  source: 'fresh' | 'saved' | 'none'
}

export async function loadForecast(b: Town, now: number, fetchFn: typeof fetch = fetch): Promise<Loaded> {
  try {
    const reply = await fetchFn(forecastUrl(b), { signal: AbortSignal.timeout(10_000) })
    if (!reply.ok) throw new Error(`Open-Meteo ${reply.status}`)
    const forecast = parseForecast(await reply.json(), b.id, now)
    // A full or blocked store must not hide a good forecast.
    await openDb().then((db) => db.put('forecasts', forecast)).catch(markSaveFailed)
    return { forecast, source: 'fresh' }
  } catch {
    const saved = await savedForecast(b.id)
    return saved ? { forecast: saved, source: 'saved' } : { forecast: null, source: 'none' }
  }
}
