import type { Page } from '@playwright/test'

const HOUR = 3_600_000

/** Answers Open-Meteo requests with the given rain and wind for the coming hours. */
export async function mockWeather(page: Page, now: number, rain: number[] | 'fail', wind = 18) {
  await page.unroute('https://api.open-meteo.com/**')
  await page.route('https://api.open-meteo.com/**', (route) => {
    if (rain === 'fail') return route.abort()
    const start = Math.floor(now / HOUR) * HOUR + HOUR
    return route.fulfill({
      json: {
        current: { wind_speed_10m: wind, time: Math.floor(now / 900_000) * 900 },
        hourly: {
          time: rain.map((_, i) => (start + i * HOUR) / 1000),
          precipitation: rain,
          wind_speed_10m: rain.map(() => wind),
        },
      },
    })
  })
}
