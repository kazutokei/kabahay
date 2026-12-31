import { expect, test } from '@playwright/test'
import { withSettings } from './helpers'

const TABS = ['/', '/shelters/', '/reports/', '/safe/']

test('all four tabs open from the navigation', async ({ page }) => {
  await withSettings(page)
  await page.goto('/')
  for (const [name, path] of [['Shelters', '/shelters/'], ['Reports', '/reports/'], ["I'm Safe", '/safe/'], ['Alerts', '/']]) {
    await page.getByRole('link', { name, exact: true }).click()
    await expect(page).toHaveURL(path)
    await expect(page.getByRole('link', { name, exact: true })).toHaveAttribute('aria-current', 'page')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  }
})

test('choosing a Cebuano area offers Bisaya once and never switches by itself', async ({ page }) => {
  await withSettings(page, { barangayChosen: false })
  await page.goto('/')
  await page.getByLabel('Choose your barangay').selectOption('lahug')
  await expect(page.getByRole('heading', { name: 'Brgy. Lahug, Cebu City' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Alerts', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Yes, use Bisaya' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'ceb')
  await expect(page.getByRole('link', { name: 'Luwas ko' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('link', { name: 'Luwas ko' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'ceb')
  await expect(page.getByText('Use Silong in Bisaya?')).toHaveCount(0)
})

test('the demo banner is on every tab', async ({ page }) => {
  await withSettings(page, { mode: 'demo' })
  for (const path of TABS) {
    await page.goto(path)
    await expect(page.getByText('DEMO: not a real alert')).toBeVisible()
  }
})

test('nothing scrolls sideways on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 700 })
  await withSettings(page, { lang: 'taglish', mode: 'demo' })
  for (const path of TABS) {
    await page.goto(path)
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(360)
  }
})

test('Ultra-Lite never asks for the brand font', async ({ page }) => {
  const fonts: string[] = []
  page.on('request', (r) => { if (r.url().includes('.woff2')) fonts.push(r.url()) })
  await withSettings(page, { lite: true })
  for (const path of TABS) await page.goto(path, { waitUntil: 'networkidle' })
  expect(fonts).toEqual([])
})

test('normal mode uses both fonts', async ({ page }) => {
  await withSettings(page)
  await page.goto('/', { waitUntil: 'networkidle' })
  const loaded = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replaceAll('"', '')))
  expect(loaded.sort()).toEqual(['Archivo', 'Atkinson Hyperlegible Next'])
})

test('no page asks for a file that does not exist', async ({ page }) => {
  const missing: string[] = []
  page.on('response', (r) => { if (r.status() === 404) missing.push(r.url()) })
  await withSettings(page)
  await page.goto('/', { waitUntil: 'networkidle' })
  expect(missing).toEqual([])
})
