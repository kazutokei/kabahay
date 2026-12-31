import { expect, test, type Page } from '@playwright/test'
import { withSettings } from './helpers'

const TILE = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')

async function watchMap(page: Page) {
  const seen = { tiles: 0, code: 0 }
  await page.route('https://tile.openstreetmap.org/**', (route) => {
    seen.tiles++
    return route.fulfill({ body: TILE, contentType: 'image/png' })
  })
  page.on('response', async (r) => {
    if (/_next\/static.*\.(js|css)/.test(r.url()) && (await r.text().catch(() => '')).includes('leaflet-container')) seen.code++
  })
  return seen
}
const cards = (page: Page) => page.getByRole('article')

test('every center is marked as sample data, nearest first', async ({ page }) => {
  await withSettings(page, { barangayId: 'lahug' })
  await page.goto('/shelters/')
  await expect(cards(page)).toHaveCount(14)
  await expect(cards(page).first()).toContainText('Brgy. Lahug, Cebu City')
  for (const card of await cards(page).all()) await expect(card).toContainText('Sample data')
  await expect(page.getByText('Sample data. Confirm with your barangay.').first()).toBeVisible()
  await expect(page.getByText('Distances from Brgy. Lahug, Cebu City')).toBeVisible()
})

test('filters combine, and an empty result can be cleared', async ({ page }) => {
  await withSettings(page, { mode: 'demo' })
  await page.goto('/shelters/')
  await page.getByText('Filters', { exact: true }).click()
  await page.getByLabel('City').selectOption('Manila')
  await expect(cards(page)).toHaveCount(1)
  await page.getByLabel('Pets allowed').check()
  await expect(page.getByText('No centers match these filters.')).toBeVisible()
  await page.getByRole('button', { name: 'Clear filters' }).first().click()
  await expect(cards(page)).toHaveCount(14)
  await page.getByRole('radio', { name: 'Full', exact: true }).check()
  await expect(cards(page)).toHaveCount(3)
})

test('location sorts the list and never leaves the phone', async ({ page, context }) => {
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation({ latitude: 8.48123, longitude: 124.63456 })
  const urls: string[] = []
  page.on('request', (r) => urls.push(r.url() + (r.postData() ?? '')))
  await withSettings(page)
  await page.goto('/shelters/')
  await expect(page.getByText('Your location stays on this phone.')).toBeVisible()
  await page.getByRole('button', { name: 'Use my location' }).click()
  await expect(page.getByText('Distances from your location')).toBeVisible()
  await expect(cards(page).first()).toContainText('Cagayan de Oro')
  expect(urls.filter((u) => u.includes('8.48123') || u.includes('124.63456'))).toEqual([])
  await page.getByRole('button', { name: 'Use my barangay' }).click()
  await expect(cards(page).first()).toContainText('Tumana')
})

test('refusing location explains itself and keeps the barangay', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (_ok, fail) => fail?.({ code: 1 } as GeolocationPositionError)
  })
  await withSettings(page)
  await page.goto('/shelters/')
  await page.getByRole('button', { name: 'Use my location' }).click()
  await expect(page.getByText('Could not get your location. Distances still use your barangay.')).toBeVisible()
  await expect(cards(page).first()).toContainText('Tumana')
})

test('the map loads only when asked, and Ultra-Lite removes it', async ({ page }) => {
  const seen = await watchMap(page)
  await withSettings(page)
  await page.goto('/shelters/', { waitUntil: 'networkidle' })
  expect(seen).toEqual({ tiles: 0, code: 0 })
  await page.getByRole('button', { name: 'Show map' }).click()
  await expect(page.locator('.leaflet-container')).toBeVisible()
  await expect(page.getByRole('link', { name: 'OpenStreetMap' })).toBeVisible()
  await expect.poll(() => seen.tiles).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByLabel('Ultra-Lite').check()
  await expect(page.locator('.leaflet-container')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /map/i })).toHaveCount(0)
})

test('Ultra-Lite never downloads the map, even in the background', async ({ page }) => {
  const seen = await watchMap(page)
  await withSettings(page, { lite: true })
  await page.goto('/shelters/')
  await expect(page.getByText('Ready to use offline')).toBeVisible()
  await expect(cards(page)).toHaveCount(14)
  await expect(page.getByRole('button', { name: /map/i })).toHaveCount(0)
  expect(seen).toEqual({ tiles: 0, code: 0 })
  const cachedMapCode = await page.evaluate(async () => {
    let found = 0
    for (const name of await caches.keys()) {
      const cache = await caches.open(name)
      for (const request of await cache.keys()) {
        if (/\.(js|css)$/.test(request.url) && (await (await cache.match(request))!.text()).includes('leaflet-container')) found++
      }
    }
    return found
  })
  expect(cachedMapCode).toBe(0)
})

test('offline, the list works and the map explains itself', async ({ page, context }) => {
  await withSettings(page)
  await page.goto('/shelters/')
  await expect(page.getByText('Ready to use offline')).toBeVisible()
  await context.setOffline(true)
  await page.reload()
  await expect(cards(page)).toHaveCount(14)
  await expect(page.getByText('The map needs a connection. The list works offline.')).toBeVisible()
})

test.describe('when the map cannot be downloaded', () => {
  test.use({ serviceWorkers: 'block' })
  test('the list stays, the map explains itself, and trying again works', async ({ page }) => {
    await watchMap(page)
    await withSettings(page)
    await page.goto('/shelters/', { waitUntil: 'networkidle' })
    await page.route('**/_next/static/**', (route) => route.abort())
    await page.getByRole('button', { name: 'Show map' }).click()
    await expect(page.getByText('The map needs a connection. The list works offline.')).toBeVisible()
    await expect(cards(page)).toHaveCount(14)
    await page.unroute('**/_next/static/**')
    await page.getByRole('button', { name: 'Show map' }).click()
    await expect(page.locator('.leaflet-container')).toBeVisible()
  })
})
