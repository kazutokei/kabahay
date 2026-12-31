import 'fake-indexeddb/auto'
import { describe, expect, test, vi } from 'vitest'
import { demoForecast } from '@/lib/demo'
import { getBarangay } from '@/lib/places'
import { clockLooksWrong, estimateLevel, isStale, loadForecast, nextHours, parseForecast, rainLevel } from '@/lib/weather'

const HOUR = 3_600_000
const now = Date.UTC(2026, 11, 31, 6, 15)
const topOfHour = Date.UTC(2026, 11, 31, 6)

/** Open-Meteo style reply: hourly values from 2 hours ago. */
const reply = (rain: (number | null)[], wind = 20) => ({
  current: { wind_speed_10m: wind },
  hourly: {
    time: rain.map((_, i) => (topOfHour + (i - 2) * HOUR) / 1000),
    precipitation: rain,
    wind_speed_10m: rain.map(() => wind),
  },
})
const rain24 = Array.from({ length: 24 }, (_, i) => i)
const ok = (body: unknown) => vi.fn().mockResolvedValue({ ok: true, json: async () => body })

describe('rain levels', () => {
  test('change at 7.5, 15 and 30 mm', () => {
    expect([0, 7.4, 7.5, 15, 15.1, 30, 30.1].map(rainLevel)).toEqual(['none', 'none', 'yellow', 'yellow', 'orange', 'orange', 'red'])
  })
})

describe('forecast', () => {
  const f = parseForecast(reply(rain24), 'lahug', now)

  test('uses hours that end after now: the 3 PM total covers 2 to 3 PM', () => {
    const hours = nextHours(f, now)
    expect(hours).toHaveLength(12)
    expect(hours[0]).toEqual({ endsAt: topOfHour + HOUR, rainMm: 3, windKph: 20 })
  })

  test('estimates from the heaviest of the next 3 hours', () => {
    expect(estimateLevel(parseForecast(reply([0, 0, 0, 1, 2, 31, 90]), 'lahug', now), now)).toBe('red')
    expect(estimateLevel(parseForecast(reply([99, 99, 99, 1, 2, 3, 90]), 'lahug', now), now)).toBe('none')
  })

  test('is unknown, never "none", when no upcoming hours are left', () => {
    expect(estimateLevel(f, now + 48 * HOUR)).toBeNull()
  })

  test('is unknown when fewer than 3 full hours are left', () => {
    const last = parseForecast(reply([0, 0, 0, 0, 0, 0]), 'lahug', now)
    expect(nextHours(last, now)).toHaveLength(3)
    expect(estimateLevel(last, now)).toBe('none')
    expect(estimateLevel(last, now + HOUR)).toBeNull()
  })

  test('a phone clock 8 hours off still shows the right hours, and is reported', () => {
    const body = { ...reply(rain24), current: { wind_speed_10m: 20, time: now / 1000 } }
    for (const wrong of [now + 8 * HOUR, now - 8 * HOUR]) {
      const f = parseForecast(body, 'lahug', wrong)
      expect(nextHours(f, wrong)[0].endsAt).toBe(topOfHour + HOUR)
      expect(clockLooksWrong(f, wrong)).toBe(true)
    }
    // Open-Meteo rounds its own time down to 15 minutes, so small gaps are normal.
    expect(clockLooksWrong(parseForecast(body, 'lahug', now + 14 * 60_000), now + 14 * 60_000)).toBe(false)
  })

  test('a forecast saved in the future means a clock was wrong', () => {
    expect(clockLooksWrong(f, now)).toBe(false)
    expect(clockLooksWrong(f, now - HOUR)).toBe(true)
  })

  test('rejects incomplete replies instead of guessing zero', () => {
    for (const bad of [null, {}, { hourly: {} }, reply([1, null, 3]), { ...reply(rain24), current: {} }, { ...reply(rain24), hourly: { ...reply(rain24).hourly, precipitation: [1] } }]) {
      expect(() => parseForecast(bad, 'lahug', now)).toThrow()
    }
  })

  test('is stale after 6 hours', () => {
    expect(isStale(f, now + 6 * HOUR)).toBe(false)
    expect(isStale(f, now + 6 * HOUR + 1)).toBe(true)
  })
})

describe('loading', () => {
  const lahug = getBarangay('lahug')

  test('sends the barangay position and saves the reply for later', async () => {
    const fetchFn = ok(reply(rain24))
    expect((await loadForecast(lahug, now, fetchFn)).source).toBe('fresh')
    const url = new URL(fetchFn.mock.calls[0][0])
    expect(url.origin).toBe('https://api.open-meteo.com')
    expect(url.searchParams.get('latitude')).toBe('10.3309')
    expect(url.searchParams.get('forecast_days')).toBe('3')
    const saved = await loadForecast(lahug, now + HOUR, vi.fn().mockRejectedValue(new TypeError('offline')))
    expect(saved.source).toBe('saved')
    expect(saved.forecast?.fetchedAt).toBe(now)
  })

  test('error pages and broken replies also use the saved forecast', async () => {
    expect((await loadForecast(lahug, now, vi.fn().mockResolvedValue({ ok: false }))).source).toBe('saved')
    expect((await loadForecast(lahug, now, ok({ hourly: {} }))).source).toBe('saved')
  })

  test('never shows another barangay its neighbor’s forecast', async () => {
    const result = await loadForecast(getBarangay('ermita'), now, vi.fn().mockRejectedValue(new TypeError('offline')))
    expect(result).toEqual({ forecast: null, source: 'none' })
  })
})

test('the demo storm really is Signal #3 with red rainfall', () => {
  const demo = demoForecast('lahug', now)
  expect(demo.windKph).toBeGreaterThanOrEqual(89)
  expect(demo.windKph).toBeLessThanOrEqual(117)
  expect(estimateLevel(demo, now)).toBe('red')
  expect(nextHours(demo, now).map((h) => h.rainMm)).toEqual([32, 34, 36, 31, 27, 22, 18, 14, 11, 8, 6, 4])
})
