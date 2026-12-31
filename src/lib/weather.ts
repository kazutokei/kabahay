import { openDb } from './db'
import type { Barangay } from './places'

export type RainLevel = 'none' | 'yellow' | 'orange' | 'red'

export interface Hour {
  /** Rain is the total for the hour that ends here. */
  endsAt: number
  rainMm: number
  windKph: number
}
export interface Forecast {
  barangayId: string
  fetchedAt: number
  windKph: number
  hours: Hour[]
}

const HOUR = 3_600_000

/** PAGASA's hourly rainfall bands. */
export function rainLevel(mm: number): RainLevel {
  if (mm > 30) return 'red'
  if (mm > 15) return 'orange'
  return mm >= 7.5 ? 'yellow' : 'none'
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
  return {
    barangayId,
    fetchedAt: now,
    windKph: windNow,
    hours: time.map((seconds, i) => ({ endsAt: seconds * 1000, rainMm: rain[i], windKph: wind[i] })),
  }
}

export const nextHours = (f: Forecast, now: number, count = 12) => f.hours.filter((h) => h.endsAt > now).slice(0, count)

/** Highest band in the next 3 hours, or null when we do not know. */
export function estimateLevel(f: Forecast, now: number): RainLevel | null {
  const hours = nextHours(f, now, 3)
  return hours.length ? rainLevel(Math.max(...hours.map((h) => h.rainMm))) : null
}

export const isStale = (f: Forecast, now: number) => now - f.fetchedAt > 6 * HOUR

function forecastUrl({ lat, lng }: Barangay) {
  const query = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lng),
    current: 'wind_speed_10m',
    hourly: 'precipitation,wind_speed_10m',
    forecast_days: '2',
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

export async function loadForecast(b: Barangay, now: number, fetchFn: typeof fetch = fetch): Promise<Loaded> {
  try {
    const reply = await fetchFn(forecastUrl(b), { signal: AbortSignal.timeout(10_000) })
    if (!reply.ok) throw new Error(`Open-Meteo ${reply.status}`)
    const forecast = parseForecast(await reply.json(), b.id, now)
    // A full or blocked store must not hide a good forecast.
    await openDb().then((db) => db.put('forecasts', forecast)).catch(() => {})
    return { forecast, source: 'fresh' }
  } catch {
    const saved = await savedForecast(b.id)
    return saved ? { forecast: saved, source: 'saved' } : { forecast: null, source: 'none' }
  }
}
