import type { Forecast } from './weather'

const HOUR = 3_600_000
export const DEMO_SIGNAL = 3
const RAIN = [32, 34, 36, 31, 27, 22, 18, 14, 11, 8, 6, 4]

/** A made-up storm. Wind stays inside Signal #3's 89 to 117 km/h. */
export function demoForecast(barangayId: string, now: number): Forecast {
  const nextHour = Math.floor(now / HOUR) * HOUR + HOUR
  return {
    barangayId,
    fetchedAt: now,
    windKph: 95,
    hours: RAIN.map((rainMm, i) => ({ endsAt: nextHour + i * HOUR, rainMm, windKph: 95 })),
  }
}
