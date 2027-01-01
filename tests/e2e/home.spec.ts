import { expect, test, type Page } from '@playwright/test'
import { DEFAULTS, mockSignals, withSettings } from './helpers'
import { mockWeather } from './weather-mock'

const NOW = Date.UTC(2026, 11, 31, 6, 15) // 2:15 PM in Manila
const RAIN = [18, 12, 8, 4, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0]

const DRY = Array(14).fill(0)
const headline = (page: Page) => page.getByRole('heading', { level: 1 })
const part = (page: Page, name: string) => page.locator(`[data-part="${name}"]`)

async function open(page: Page, rain: number[] | 'fail', { wind, ...settings }: Parameters<typeof withSettings>[1] & { wind?: number } = {}) {
  await withSettings(page, settings)
  await page.clock.install({ time: NOW })
  await mockWeather(page, NOW, rain, wind)
  await page.goto('/')
}

for (const [name, rain, wind, says] of [
  ['dry', DRY, 18, 'Good day to pack.'],
  ['31 mm', [31, ...DRY], 18, 'Get ready to leave.'],
  ['16 mm', [16, ...DRY], 18, 'Heavy rain.'],
  ['strong wind', DRY, 45, 'Strong wind.'],
] as [string, number[], number, string][]) {
  test(`the headline follows the forecast: ${name}`, async ({ page }) => {
    await open(page, rain, { wind })
    await expect(headline(page)).toHaveText(says)
  })
}

test('live weather names no signal and is marked as an estimate', async ({ page }) => {
  await open(page, RAIN, { wind: 45 })
  await expect(headline(page)).toHaveText('Heavy rain.')
  await expect(page.getByText('Bring loose things inside.')).toBeVisible()
  await expect(page.getByText('Estimate, not a PAGASA warning')).toBeVisible()
  await expect(page.getByText('18 mm/h')).toBeVisible()
  await expect(page.getByText('45 km/h')).toBeVisible()
  await expect(page.getByText(/signal\s*#?\d/i)).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Open PAGASA' })).toHaveAttribute('href', /pagasa\.dost\.gov\.ph/)
  await expect(page.getByText('Heaviest: 18 mm, 2:00 PM to 3:00 PM')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Weather data by Open-Meteo' })).toBeVisible()
})

test('a PAGASA signal for this barangay is shown with its storm, bulletin and time', async ({ page }) => {
  await withSettings(page)
  await mockSignals(page, {
    ok: true,
    checkedAt: new Date(NOW).toISOString(),
    bulletins: [{ cyclone: 'Typhoon Rosal', bulletinNumber: 'Tropical Cyclone Bulletin #9', issuedAt: '2026-12-31T03:00:00.000Z', sourceUrl: 'https://www.pagasa.dost.gov.ph/tropical-cyclone/severe-weather-bulletin', signals: [{ level: 2, areas: ['Metro Manila', 'Rizal'] }] }],
  })
  await page.clock.install({ time: NOW })
  await mockWeather(page, NOW, RAIN)
  await page.goto('/')
  await expect(headline(page)).toHaveText('Signal #2 is up.')
  await expect(page.getByText('Typhoon Rosal, Tropical Cyclone Bulletin #9')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Open PAGASA' })).toHaveCount(1)
})

const raise = (page: Page, level: number) => mockSignals(page, {
  ok: true, checkedAt: new Date(NOW).toISOString(),
  bulletins: [{ cyclone: 'Typhoon Rosal', bulletinNumber: 'Tropical Cyclone Bulletin #9', issuedAt: new Date(NOW).toISOString(), sourceUrl: 'https://www.pagasa.dost.gov.ph/', signals: [{ level, areas: ['Metro Manila'] }] }],
})

for (const lang of ['en', 'taglish', 'bisaya'] as const) {
  test(`a high signal on a calm day is the first thing on a short phone: ${lang}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 })
    await withSettings(page, { lang })
    await raise(page, 4)
    await page.clock.install({ time: NOW })
    await mockWeather(page, NOW, DRY)
    await page.goto('/')
    await expect(headline(page)).toContainText('Signal #4')
    await expect(page.locator('.kabahay-art')).toHaveCount(1)
    await expect(part(page, 'sun')).toHaveCount(0)
    const tabs = (await page.locator('[data-lamp]').boundingBox())!.y
    const box = (await page.getByText('Typhoon Rosal').boundingBox())!
    expect(box.y + box.height).toBeLessThanOrEqual(tabs)
  })
}

test('a signal shows without a forecast, which can still be asked for', async ({ page }) => {
  await withSettings(page)
  await raise(page, 1)
  await page.clock.install({ time: NOW })
  await mockWeather(page, NOW, 'fail')
  await page.goto('/')
  await expect(headline(page)).toHaveText('Signal #1 is up.')
  await mockWeather(page, NOW, [31, ...DRY])
  await page.getByRole('button', { name: 'Refresh' }).click()
  await expect(page.getByText('31 mm/h')).toBeVisible()
  await expect(headline(page)).toHaveText('Signal #1 is up.')
  await expect(page.getByText('Serious flooding is likely in low areas.')).toBeVisible()
})

test('a screen left open gets a new signal by itself', async ({ page }) => {
  await open(page, DRY)
  await expect(headline(page)).toHaveText('Good day to pack.')
  await page.context().unrouteAll()
  await raise(page, 3)
  await page.clock.runFor(17 * 60_000)
  await expect(headline(page)).toHaveText('Signal #3 is up.')
})

for (const lang of ['en', 'taglish', 'bisaya'] as const) {
  test(`with text at 200%, the headline and the tabs still fit a narrow phone: ${lang}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await open(page, DRY, { lang })
    await page.addStyleTag({ content: 'html{font-size:200%!important}' })
    await expect(part(page, 'sun')).toHaveCount(1)
    const cut = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('h1, nav a')].filter((el) => {
      const words = document.createRange()
      words.selectNodeContents(el)
      const { left, right } = words.getBoundingClientRect()
      const box = el.getBoundingClientRect()
      return left < box.left - 1 || right > box.right + 1 || right > innerWidth
    }).map((el) => el.innerText))
    expect(cut).toEqual([])
  })
}

test('almost no rain is one sentence, not a chart', async ({ page }) => {
  await open(page, [0, 0, 0.2, ...DRY])
  await expect(page.getByText('Almost no rain. At most 0.2 mm in an hour.')).toBeVisible()
  await expect(page.locator('[data-rain-bars]')).toHaveCount(0)
})

test('dry hours have no bar, and the flood line is explained', async ({ page }) => {
  await open(page, RAIN)
  await expect(page.locator('[data-rain-bars] [data-bar]')).toHaveCount(6)
  await expect(page.getByText('Above this line, low areas may flood')).toBeVisible()
})

test('the demo shows both warnings, and turning it off brings live weather back', async ({ page }) => {
  await open(page, RAIN, { mode: 'demo' })
  await expect(headline(page)).toHaveText('Stay inside.')
  await expect(page.getByText('Keep away from windows.')).toBeVisible()
  await expect(page.getByText('Serious flooding is likely in low areas.')).toBeVisible()
  await expect(page.getByText('Wind Signal')).toBeVisible()
  await expect(page.getByText('95 km/h')).toBeVisible()
  await page.getByRole('button', { name: 'Turn off demo' }).click()
  await expect(headline(page)).toHaveText('Heavy rain.')
  await expect(page.getByText('Wind Signal')).toHaveCount(0)
})

test('a missing forecast never looks safe', async ({ page }) => {
  await open(page, 'fail')
  await expect(headline(page)).toHaveText('No forecast yet.')
  await expect(page.getByText('This does not mean it is safe.')).toBeVisible()
  await expect(part(page, 'cloud')).toHaveCount(1)
  await expect(part(page, 'sun')).toHaveCount(0)
  await mockWeather(page, NOW, DRY)
  await page.getByRole('button', { name: 'Refresh' }).click()
  await expect(headline(page)).toHaveText('Good day to pack.')
})

test('an old calm forecast is doubted', async ({ page }) => {
  await open(page, Array(40).fill(0))
  await expect(headline(page)).toHaveText('Good day to pack.')
  await expect(part(page, 'sun')).toHaveCount(1)
  await mockWeather(page, NOW, 'fail')
  await page.clock.setSystemTime(NOW + 7 * 3_600_000 + 60_000)
  await page.reload()
  await expect(headline(page)).toHaveText('Forecast may be wrong.')
  await expect(page.getByText('Forecast: 7 h ago')).toBeVisible()
  await expect(part(page, 'cloud')).toHaveCount(1)
  await expect(part(page, 'moon')).toHaveCount(0)
})

test('the picture changes with the headline while the page is open', async ({ page }) => {
  await open(page, DRY)
  await expect(part(page, 'sun')).toHaveCount(1)
  await mockWeather(page, NOW, [31, ...DRY])
  await page.getByRole('button', { name: 'Refresh' }).click()
  await expect(headline(page)).toHaveText('Get ready to leave.')
  await expect(part(page, 'rain')).toHaveCount(1)
  await expect(part(page, 'sun')).toHaveCount(0)
})

test('the go-bag fact jumps to the list and counts to 12', async ({ page }) => {
  await open(page, DRY)
  await page.getByRole('link', { name: 'Go-bag: 0/12' }).click()
  await expect(page.getByLabel('Whistle')).toBeInViewport()
  await page.getByLabel('Whistle').check()
  await expect(page.getByRole('link', { name: 'Go-bag: 1/12' })).toHaveCount(1)
})

test('the first screen fits a short phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  for (const [lang, mode, rain] of [['en', 'live', DRY], ['taglish', 'live', [31, ...DRY]], ['bisaya', 'live', [31, ...DRY]], ['taglish', 'demo', DRY], ['bisaya', 'demo', DRY]] as ['en', 'live', number[]][]) {
    await page.clock.install({ time: NOW })
    await mockWeather(page, NOW, rain)
    await page.goto('/privacy/')
    await page.evaluate((s) => localStorage.setItem('kabahay.settings.v1', JSON.stringify(s)), { ...DEFAULTS, lang, mode })
    await page.goto('/')
    await expect(page.locator('[data-tour="conn"]')).toBeVisible()
    await expect(page.locator('.kabahay-art')).toHaveCount(1)
    // The round Home button stands a little above the tabs.
    const tabs = (await page.locator('[data-lamp]').boundingBox())!.y
    for (const el of [headline(page), page.locator('dl')]) {
      const box = (await el.boundingBox())!
      expect(box.y, `${lang} ${mode}`).toBeGreaterThanOrEqual(0)
      expect(box.y + box.height, `${lang} ${mode}`).toBeLessThanOrEqual(tabs)
    }
  }
})

test('an old saved forecast is shown with its age and a warning', async ({ page }) => {
  await withSettings(page)
  await page.clock.install({ time: NOW })
  await mockWeather(page, NOW, RAIN)
  await page.goto('/')
  await expect(page.getByText('Forecast: just now').first()).toBeVisible()
  await mockWeather(page, NOW, 'fail')
  await page.clock.setSystemTime(NOW + 7 * 3_600_000 + 60_000)
  await page.reload()
  await expect(page.getByText('Forecast: 7 h ago').first()).toBeVisible()
  await expect(page.getByText('This forecast is over 6 hours old and may be wrong.')).toBeVisible()
})

test('go-bag ticks survive an offline reload', async ({ page, context }) => {
  await withSettings(page)
  await page.goto('/')
  await expect(page.getByLabel('Whistle')).toBeHidden()
  await page.getByRole('link', { name: /^Go-bag/ }).click()
  await page.getByLabel('Drinking water, 3 days').check()
  await page.getByLabel('Whistle').check()
  await expect(page.getByText('Ready to use offline')).toBeVisible()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('link', { name: 'Go-bag: 2/12' })).toBeVisible()
  await page.getByRole('link', { name: /^Go-bag/ }).click()
  await expect(page.getByLabel('Whistle')).toBeChecked()
})

test('emergency numbers dial, and Ultra-Lite lists the rain as text', async ({ page }) => {
  await withSettings(page, { lite: true, mode: 'demo' })
  await page.clock.install({ time: NOW })
  await page.goto('/')
  await expect(page.getByRole('link', { name: /911/ }).first()).toHaveAttribute('href', 'tel:911')
  await expect(page.getByRole('link', { name: /143/ })).toHaveAttribute('href', 'tel:143')
  await expect(page.getByRole('listitem').filter({ hasText: '2 PM to 3 PM' })).toHaveText('2 PM to 3 PM 32 mm')
})

test('a wrong phone clock is pointed out, and the hours stay right', async ({ page }) => {
  await withSettings(page)
  await page.clock.install({ time: NOW + 8 * 3_600_000 })
  await mockWeather(page, NOW, RAIN)
  await page.goto('/')
  await expect(page.getByText("This phone's clock looks wrong.")).toBeVisible()
  await expect(page.getByText('Heaviest: 18 mm, 2:00 PM to 3:00 PM')).toBeVisible()
})

test('coming back to the app gets new weather, and a short forecast says where it ends', async ({ page }) => {
  await withSettings(page)
  await page.clock.install({ time: NOW })
  await mockWeather(page, NOW, RAIN)
  await page.goto('/')
  await expect(headline(page)).toHaveText('Heavy rain.')
  await page.clock.setSystemTime(NOW + 5 * 3_600_000)
  await mockWeather(page, NOW + 5 * 3_600_000, [0, 0, 0, 0])
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(headline(page)).toHaveText('Good time to pack.')
  await expect(page.getByText('This forecast ends at 11:00 PM.')).toBeVisible()
})

test('when storage is full, a go-bag tick says it will not be saved', async ({ page }) => {
  await withSettings(page)
  await page.goto('/')
  await page.getByRole('link', { name: /^Go-bag/ }).click()
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError') } })
  await page.getByLabel('Whistle').check()
  await expect(page.getByText('Your changes will be lost when you close KaBahay.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Go-bag: 1/12' })).toBeVisible()
})
