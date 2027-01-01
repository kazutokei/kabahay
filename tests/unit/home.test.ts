import { describe, expect, test } from 'vitest'
import { demoForecast } from '@/lib/demo'
import { homeState } from '@/lib/home'
import type { TownSignal } from '@/lib/signals'
import type { Forecast } from '@/lib/weather'

const HOUR = 3_600_000
const now = Date.UTC(2026, 11, 31, 6, 15) // 2:15 PM in Manila
const nextHour = Math.floor(now / HOUR) * HOUR + HOUR

/** `rain` is mm for each coming hour, dry after that. `later` is the wind from hour 7 on. */
function forecast({ rain = [], hours = 12, wind = 10, later = wind, age = 0, clockOffset }: {
  rain?: number[]; hours?: number; wind?: number; later?: number; age?: number; clockOffset?: number
} = {}): Forecast {
  return {
    barangayId: 'tumana',
    fetchedAt: now + (clockOffset ?? 0) - age * HOUR,
    ...(clockOffset && { clockOffset }),
    windKph: wind,
    hours: Array.from({ length: hours }, (_, i) => ({ endsAt: nextHour + i * HOUR, rainMm: rain[i] ?? 0, windKph: i < 6 ? wind : later })),
  }
}
const live = (f: Forecast | null, at = now) => homeState({ demo: false, loading: false, forecast: f, now: at })
const wetInHour7 = [0, 0, 0, 0, 0, 0, 8]

describe('what Home says and draws', () => {
  test.each([
    ['red rain', forecast({ rain: [31] }), 'red', 'storm', false, true],
    ['orange rain', forecast({ rain: [0, 16] }), 'orange', 'rain', false, true],
    ['yellow rain', forecast({ rain: [0, 0, 8] }), 'yellow', 'cloudy', false, false],
    ['wind of 39', forecast({ wind: 39, later: 10 }), 'wind', 'cloudy', true, false],
    ['wind just under 39', forecast({ wind: 38.9 }), 'calm', 'clear', false, false],
    ['rain in hour 7', forecast({ rain: wetInHour7 }), 'later', 'cloudy', false, false],
    ['wind in hour 7', forecast({ later: 45 }), 'later', 'cloudy', false, false],
    ['only 6 hours known', forecast({ hours: 6 }), 'partial', 'cloudy', false, false],
    ['a dry, calm day', forecast(), 'calm', 'clear', false, false],
  ])('%s', (_, f, headline, sky, windy, water) => {
    const state = live(f)
    expect(state.headline).toBe(headline)
    expect(state.scene).toEqual({ sky, windy, water, night: false })
    expect(state.notices).toEqual([])
    expect(state.second).toBeUndefined()
  })

  test('before the clock or the forecast is ready', () => {
    expect(homeState({ demo: false, loading: false, forecast: forecast(), now: 0 }).headline).toBe('loading')
    const loading = homeState({ demo: false, loading: true, forecast: null, now })
    expect(loading.headline).toBe('loading')
    expect(loading.scene).toMatchObject({ sky: 'cloudy', water: false })
  })

  test('a missing or nearly finished forecast never looks clear', () => {
    for (const f of [null, forecast({ hours: 2 })]) {
      const state = live(f)
      expect(state.headline).toBe('unknown')
      expect(state.scene.sky).toBe('cloudy')
      expect(state.level).toBeNull()
    }
  })

  test('the demo gives both warnings', () => {
    const state = homeState({ demo: true, loading: true, forecast: demoForecast('tumana', now), now })
    expect(state).toMatchObject({ headline: 'demo', second: 'rain', level: 'red', notices: [] })
    expect(state.scene).toMatchObject({ sky: 'storm', windy: true, water: true })
  })

  test('strong wind is not lost behind a rain warning', () => {
    const state = live(forecast({ rain: [31], wind: 50 }))
    expect(state).toMatchObject({ headline: 'red', second: 'wind' })
    expect(state.scene.windy).toBe(true)
  })

  test('calm is doubted when the forecast is old or the clock is wrong', () => {
    expect(live(forecast({ age: 7 }))).toMatchObject({ headline: 'doubt', notices: ['stale'], scene: { sky: 'cloudy' } })
    expect(live(forecast({ hours: 6, age: 7 })).headline).toBe('doubt')
    expect(live(forecast({ clockOffset: 8 * HOUR }), now + 8 * HOUR)).toMatchObject({ headline: 'doubt', notices: ['clock'], scene: { sky: 'cloudy' } })
  })

  test('a warning stays when the forecast is old', () => {
    expect(live(forecast({ rain: [31], age: 7 }))).toMatchObject({ headline: 'red', notices: ['stale'], scene: { sky: 'storm' } })
  })

  const raised = (level: 1 | 2 | 3 | 4 | 5): TownSignal => ({ status: 'signal', level, cyclone: 'Typhoon Test', bulletinNumber: '#1', issuedAt: now, sourceUrl: '' })
  const withSignal = (signal: TownSignal, f: Forecast | null, more = {}) => homeState({ demo: false, loading: false, forecast: f, now, signal, ...more })

  test.each([1, 2, 3, 4, 5] as const)('Signal #%i comes before a calm forecast', (level) => {
    const state = withSignal(raised(level), forecast())
    expect(state).toMatchObject({ headline: 'signal', level: 'none', scene: { sky: level >= 3 ? 'storm' : 'cloudy', windy: true } })
    expect(state.second).toBeUndefined()
  })
  test('a signal shows with no forecast, while one loads, and next to heavy rain', () => {
    expect(withSignal(raised(2), null)).toMatchObject({ headline: 'signal', level: null })
    expect(withSignal(raised(2), null, { loading: true }).headline).toBe('signal')
    expect(withSignal(raised(1), forecast({ rain: [31] }))).toMatchObject({ headline: 'signal', second: 'rain', scene: { sky: 'storm' } })
    expect(withSignal(raised(4), forecast({ age: 7 }))).toMatchObject({ headline: 'signal', notices: ['stale'] })
  })
  test('the demo is never mixed with a real signal', () => {
    expect(withSignal(raised(1), demoForecast('tumana', now), { demo: true }).headline).toBe('demo')
  })
  test('a signal that may cover this town is never called a good day', () => {
    const near: TownSignal = { status: 'unverified', near: true, sourceUrl: '' }
    for (const f of [forecast(), forecast({ rain: wetInHour7 }), forecast({ age: 7 }), null]) expect(withSignal(near, f).headline).toBe('near')
    expect(withSignal(near, forecast({ rain: [31] })).headline).toBe('red')
    expect(withSignal(near, forecast({ wind: 45 })).headline).toBe('wind')
  })
  test('a signals page that could not be read changes nothing', () => {
    expect(withSignal({ status: 'unverified', sourceUrl: '' }, forecast()).headline).toBe('calm')
  })

  test('night follows the weather service when the phone clock is wrong', () => {
    // The phone says 10:15 PM. It is really 2:15 PM.
    expect(live(forecast({ clockOffset: 8 * HOUR }), now + 8 * HOUR).scene.night).toBe(false)
    expect(homeState({ demo: false, loading: false, forecast: null, now: now + 8 * HOUR }).scene.night).toBe(true)
  })
})
