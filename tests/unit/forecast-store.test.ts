import { expect, test, vi } from 'vitest'
import type { Forecast, Loaded } from '@/lib/weather'
import { getTown } from '@/lib/places'

const saved = vi.fn<() => Promise<Forecast | undefined>>()
const load = vi.fn<() => Promise<Loaded>>()
vi.mock('@/lib/weather', () => ({ savedForecast: () => saved(), loadForecast: () => load() }))
const { refreshForecast, currentForecast } = await import('@/lib/forecast-store')

const forecast = (fetchedAt: number): Forecast => ({ barangayId: 'Cebu City, Cebu', fetchedAt, windKph: 10, hours: [] })

test('losing signal keeps the forecast on screen, even if it could not be saved', async () => {
  const lahug = getTown('lahug')
  const fresh = forecast(Date.now() - 20 * 60_000)
  saved.mockResolvedValue(undefined)
  load.mockResolvedValue({ forecast: fresh, source: 'fresh' })
  await refreshForecast(lahug)
  expect(currentForecast()).toBe(fresh)

  load.mockResolvedValue({ forecast: null, source: 'none' })
  await refreshForecast(lahug)
  expect(currentForecast()).toBe(fresh)

  const older = forecast(fresh.fetchedAt - 3_600_000)
  saved.mockResolvedValue(older)
  load.mockResolvedValue({ forecast: older, source: 'saved' })
  await refreshForecast(lahug)
  expect(currentForecast()).toBe(fresh)
})
