import { expect, test } from '@playwright/test'

/**
 * Checks a published copy that lives in a folder, such as https://kazutokei.github.io/kabahay/. Nothing is mocked.
 * Run: PUBLISHED_URL=https://kazutokei.github.io/kabahay/ npx playwright test published
 */
const site = process.env.PUBLISHED_URL ?? ''
test.skip(!site, 'Set PUBLISHED_URL to check a published site')
test.setTimeout(60_000)

const SETTINGS = { barangayId: 'tumana', barangayChosen: true, lang: 'en', lite: false, theme: 'light', mode: 'live', bisayaOffered: true, agreed: '2026-12-31', tourDone: true }

test('every file loads, and every tab works with no connection', async ({ page, context }) => {
  await page.addInitScript((s) => localStorage.setItem('kabahay.settings.v1', JSON.stringify(s)), SETTINGS)
  const origin = new URL(site).origin
  const broken: string[] = []
  context.on('response', (r) => void (r.url().startsWith(origin) && r.status() >= 400 && !r.url().endsWith('/signals.json') && broken.push(`${r.status()} ${r.url()}`)))
  await page.goto(site)
  await expect(page.getByText('Ready to use offline')).toBeVisible({ timeout: 30_000 })
  await expect(page.locator('[data-tour="conn"]')).toContainText('Online')
  expect(await page.evaluate(async () => (await document.fonts.ready, [...document.fonts].filter((f) => f.status === 'loaded').length))).toBeGreaterThan(0)
  // Icons, the install file and the page someone lands on from a status link.
  const hrefs = await page.locator('link[rel="manifest"], link[rel="icon"], link[rel="apple-touch-icon"]').evaluateAll((els) => els.map((el) => (el as HTMLLinkElement).href))
  const manifest = await (await page.request.get(hrefs.find((h) => h.includes('manifest'))!)).json()
  const files = [...hrefs, new URL('card.html', site).href, ...[manifest.start_url, ...manifest.icons.map((i: { src: string }) => i.src)].map((p: string) => new URL(p, site).href)]
  for (const file of files) expect((await page.request.get(file)).status(), file).toBe(200)
  expect(new URL(manifest.start_url, site).href).toBe(site)

  await context.setOffline(true)
  for (const path of ['shelters/', 'reports/', 'safe/', 'privacy/', 'terms/', '']) {
    await page.goto(new URL(path, site).href)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  }
  for (const name of ['Shelters', 'Reports', "I'm Safe", 'Home']) {
    await page.getByRole('link', { name, exact: true }).click()
    await expect(page.getByRole('link', { name, exact: true })).toHaveAttribute('aria-current', 'page')
  }
  expect(broken).toEqual([])
})

test('a status link opens the status card', async ({ page }) => {
  await page.addInitScript((s) => localStorage.setItem('kabahay.settings.v1', JSON.stringify(s)), SETTINGS)
  await page.goto(new URL('safe/', site).href)
  await page.getByLabel('Your name').fill('Ana')
  await page.getByRole('radio', { name: 'Safe at home' }).check()
  await page.getByRole('button', { name: 'Share how I am' }).click()
  const link = await page.locator('a[href*="card.html"]').first().getAttribute('href')
  expect(link).toContain(`${site}card.html#1.`)
  await page.goto(link!)
  await expect(page.getByText('Ana').first()).toBeVisible()
})
