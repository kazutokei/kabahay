import { expect, test } from '@playwright/test'
import { pickTown, statusLine, withSettings } from './helpers'

const TABS = ['/', '/shelters/', '/reports/', '/safe/']

test('all four tabs open from the navigation', async ({ page }) => {
  await withSettings(page)
  await page.goto('/')
  for (const [name, path] of [['Shelters', '/shelters/'], ['Reports', '/reports/'], ["I'm Safe", '/safe/'], ['Home', '/']]) {
    await page.getByRole('link', { name, exact: true }).click()
    await expect(page).toHaveURL(path)
    await expect(page.getByRole('link', { name, exact: true })).toHaveAttribute('aria-current', 'page')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  }
})

test('choosing a Cebuano area offers Bisaya once and never switches by itself', async ({ page }) => {
  await withSettings(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Tumana, Marikina City. Change' }).click()
  await pickTown(page.getByRole('combobox', { name: 'City or town' }), 'Cebu City, Cebu')
  await expect(page.getByRole('button', { name: 'Cebu City, Cebu. Change' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Home', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Yes, use Bisaya' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'ceb')
  await expect(page.getByRole('link', { name: 'Luwas ko' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('link', { name: 'Luwas ko' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'ceb')
  await expect(page.getByText('Use KaBahay in Bisaya?')).toHaveCount(0)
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

test('911 is on every tab, in the same place', async ({ page }) => {
  await withSettings(page)
  const boxes = []
  for (const path of [...TABS, '/privacy/']) {
    await page.goto(path)
    const call = page.locator('header').locator('a[href="tel:911"]')
    await expect(call, path).toHaveCount(1)
    await expect(call).toHaveAccessibleName('Call 911')
    boxes.push((await call.boundingBox())!)
  }
  for (const box of boxes) {
    expect(Math.abs(box.x - boxes[0].x)).toBeLessThanOrEqual(1)
    expect(Math.abs(box.y - boxes[0].y)).toBeLessThanOrEqual(1)
  }
})

test('language is changed in Settings', async ({ page }) => {
  await withSettings(page)
  await page.goto('/')
  await expect(page.locator('header select')).toHaveCount(0)
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('radio', { name: 'Bisaya' }).check()
  await expect(page.locator('html')).toHaveAttribute('lang', 'ceb')
})

test('tapping the barangay opens Settings', async ({ page }) => {
  await withSettings(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Tumana, Marikina City. Change' }).click()
  await expect(page.getByRole('combobox', { name: 'City or town' })).toBeFocused()
})

test('the status line shows only when needed', async ({ page, context }) => {
  await withSettings(page)
  await page.goto('/')
  await expect(page.getByText('Ready to use offline')).toBeVisible()
  await expect(statusLine(page)).toHaveCount(0)
  await context.setOffline(true)
  for (const path of TABS) {
    await page.goto(path)
    await expect(statusLine(page), path).toContainText('Offline')
  }
})

test('large text at 360px does not hide 911', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 700 })
  await withSettings(page, { lang: 'taglish', barangayId: 'subangdaku', bisayaOffered: true })
  for (const path of TABS) {
    await page.goto(path)
    await page.addStyleTag({ content: 'html { font-size: 200% }' })
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(360)
    const items = await page.locator('header :is(a, button, h1)').evaluateAll((all) => all.map((el) => {
      const r = el.getBoundingClientRect()
      return { call: el.matches('a[href="tel:911"]'), left: r.left, top: r.top, right: r.right, bottom: r.bottom, cut: el.scrollWidth > el.clientWidth + 1 }
    }))
    const call = items.find((i) => i.call)!
    expect(call.right).toBeLessThanOrEqual(360)
    for (const item of items) {
      expect(item.cut, path).toBe(false)
      expect(item.right, path).toBeLessThanOrEqual(360)
      // The barangay sits on its own line, under 911. Everything else sits beside it.
      if (!item.call && item.top < call.bottom) expect(item.right, path).toBeLessThanOrEqual(call.left)
    }
  }
})

test('dark mode follows the phone until the person chooses', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await withSettings(page, { theme: 'light' })
  await page.evaluate(() => localStorage.clear())
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})

test('asking the phone for more contrast makes quiet text stronger', async ({ page }) => {
  await withSettings(page)
  await page.goto('/')
  const muted = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--muted').trim())
  const before = await muted()
  await page.emulateMedia({ contrast: 'more' })
  expect(await muted()).not.toBe(before)
})

test('the lamp sits on the open tab, and its icon rises into it', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await withSettings(page)
  await page.goto('/')
  const middle = (box: { x: number; y: number; width: number; height: number } | null) => [box!.x + box!.width / 2, box!.y + box!.height / 2]
  for (const name of ['Home', "I'm Safe", 'Shelters', 'Reports']) {
    const tab = page.getByRole('link', { name, exact: true })
    await tab.click()
    await expect(tab).toHaveAttribute('aria-current', 'page')
    await expect(async () => {
      const lamp = middle(await page.locator('[data-lamp]').boundingBox())
      const icon = middle(await tab.locator('svg').boundingBox())
      expect(Math.abs(lamp[0] - icon[0])).toBeLessThan(1)
      expect(Math.abs(lamp[1] - icon[1])).toBeLessThan(1)
    }).toPass({ timeout: 3000 })
  }
})

test('the lamp does not glide for people who turned motion off, or in Ultra-Lite', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await withSettings(page, { lite: true })
  await page.goto('/')
  const time = () => page.locator('.nav-glide').last().evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration))
  expect(await time()).toBe(0)
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByLabel('Ultra-Lite').uncheck()
  await expect.poll(time).toBeGreaterThan(0.2)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect(await time()).toBeLessThan(0.001)
})

test('wide screens keep the plain bar', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 })
  await withSettings(page)
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Home', exact: true })).toBeVisible()
  await expect(page.locator('[data-lamp]')).toBeHidden()
})

test('only the open tab has a solid icon', async ({ page }) => {
  await withSettings(page)
  await page.goto('/')
  const solid = () => page.locator('nav a').evaluateAll((all) => all.filter((el) => getComputedStyle(el.querySelector('g.nav-face')!).opacity === '1').map((el) => el.textContent))
  await expect.poll(solid).toEqual(['Home'])
  await page.getByRole('link', { name: 'Reports', exact: true }).click()
  await expect.poll(solid).toEqual(['Reports'])
})

test('choosing Bisaya changes the whole app', async ({ page }) => {
  await withSettings(page, { mode: 'demo' })
  await page.goto('/')
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('radio', { name: 'Bisaya' }).check()
  await expect(page.getByRole('heading', { name: 'Pabilin sa sulod.' })).toBeVisible()
  await expect(page.getByText('Ulan sa sunod nga 12 ka oras')).toBeVisible()
  await expect(page.getByText('Stay inside.')).toHaveCount(0)
})
