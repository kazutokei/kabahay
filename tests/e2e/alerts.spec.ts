import { expect, test } from '@playwright/test'
import { withSettings } from './helpers'
import { mockWeather } from './weather-mock'

const NOW = Date.UTC(2026, 11, 31, 6, 15) // 2:15 PM in Manila
const RAIN = [18, 12, 8, 4, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0]

test('live weather is an estimate and never shows a storm signal', async ({ page }) => {
  await withSettings(page)
  await page.clock.install({ time: NOW })
  await mockWeather(page, NOW, RAIN)
  await page.goto('/')
  const rain = page.getByRole('region', { name: 'Rainfall estimate' })
  await expect(rain).toContainText('Orange')
  await expect(rain).toContainText('Estimate, not a PAGASA warning')
  await expect(page.getByRole('region', { name: 'Wind', exact: true })).toContainText('18 km/h')
  await expect(page.getByText(/#\d/)).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Open PAGASA' })).toHaveAttribute('href', /pagasa\.dost\.gov\.ph/)
  await expect(page.getByText('Heaviest: 18 mm in the hour to 3:00 PM')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Weather data by Open-Meteo' })).toBeVisible()
})

test('the simulator shows Signal #3, and turning it off brings live weather back', async ({ page }) => {
  await withSettings(page)
  await page.clock.install({ time: NOW })
  await mockWeather(page, NOW, RAIN)
  await page.goto('/')
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByLabel('Storm Simulator').check()
  await expect(page.getByText('DEMO: not a real alert')).toBeVisible()
  await expect(page.getByText('#3', { exact: true })).toBeVisible()
  await expect(page.getByText('Red', { exact: true })).toBeVisible()
  await expect(page.getByText('Wind: 95 km/h')).toBeVisible()
  await page.getByLabel('Storm Simulator').uncheck()
  await expect(page.getByText('Orange', { exact: true })).toBeVisible()
  await expect(page.getByText('#3', { exact: true })).toHaveCount(0)
})

test('with no forecast at all, it says so and shows no level', async ({ page }) => {
  await withSettings(page)
  await mockWeather(page, NOW, 'fail')
  await page.goto('/')
  await expect(page.getByText('No rain forecast available')).toBeVisible()
  await expect(page.getByText('This does not mean it is safe.')).toBeVisible()
  await expect(page.getByText('Below warning level')).toHaveCount(0)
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
  await expect(page.getByText('0 of 12')).toBeVisible()
  await expect(page.getByLabel('Whistle')).toBeHidden()
  await page.getByText('Go-bag').click()
  await page.getByLabel('Drinking water, 3 days').check()
  await page.getByLabel('Whistle').check()
  await expect(page.getByText('Ready to use offline')).toBeVisible()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText('2 of 12')).toBeVisible()
  await page.getByText('Go-bag').click()
  await expect(page.getByLabel('Whistle')).toBeChecked()
})

test('emergency numbers dial, and Ultra-Lite lists the rain as text', async ({ page }) => {
  await withSettings(page, { lite: true, mode: 'demo' })
  await page.clock.install({ time: NOW })
  await page.goto('/')
  await expect(page.getByRole('link', { name: /911/ }).first()).toHaveAttribute('href', 'tel:911')
  await expect(page.getByRole('link', { name: /143/ })).toHaveAttribute('href', 'tel:143')
  await expect(page.getByText('3:00 PM: 32 mm')).toBeVisible()
})

test('a wrong phone clock is pointed out, and the hours stay right', async ({ page }) => {
  await withSettings(page)
  await page.clock.install({ time: NOW + 8 * 3_600_000 })
  await mockWeather(page, NOW, RAIN)
  await page.goto('/')
  await expect(page.getByText("This phone's clock looks wrong.")).toBeVisible()
  await expect(page.getByText('Heaviest: 18 mm in the hour to 3:00 PM')).toBeVisible()
})

test('coming back to the app gets new weather, and a short forecast says where it ends', async ({ page }) => {
  await withSettings(page)
  await page.clock.install({ time: NOW })
  await mockWeather(page, NOW, RAIN)
  await page.goto('/')
  await expect(page.getByText('Orange', { exact: true })).toBeVisible()
  await page.clock.setSystemTime(NOW + 5 * 3_600_000)
  await mockWeather(page, NOW + 5 * 3_600_000, [0, 0, 0, 0])
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(page.getByText('Below warning level')).toBeVisible()
  await expect(page.getByText('This forecast ends at 11:00 PM.')).toBeVisible()
})

test('when storage is full, a go-bag tick says it will not be saved', async ({ page }) => {
  await withSettings(page)
  await page.goto('/')
  await page.getByText('Go-bag').click()
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError') } })
  await page.getByLabel('Whistle').check()
  await expect(page.getByText('Your changes will be lost when you close Silong.')).toBeVisible()
  await expect(page.getByText('1 of 12')).toBeVisible()
})
