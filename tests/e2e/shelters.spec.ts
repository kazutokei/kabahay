import { expect, test, type Page } from '@playwright/test'
import { pickOption, savedForOffline, withSettings } from './helpers'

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
/** All of them, including those waiting behind "Farther away". */
const cards = (page: Page) => page.locator('article')

test('every center is marked as sample data, nearest first', async ({ page }) => {
  await withSettings(page, { barangayId: 'lahug' })
  await page.goto('/shelters/')
  await expect(cards(page)).toHaveCount(14)
  await cards(page).first().getByRole('button', { name: 'See details' }).click()
  await expect(cards(page).first()).toContainText('Brgy. Lahug, Cebu City')
  await expect(page.getByText('Sample data. Confirm with your barangay.')).toHaveCount(1)
  await expect(page.getByText('Sample data. Confirm with your barangay.')).toBeVisible()
  await expect(page.locator('article :is(h2, h3)', { hasText: /Sample / })).toHaveCount(14)
  await expect(page.getByText('Distances from Brgy. Lahug, Cebu City')).toBeVisible()
})

test('filters combine, and an empty result can be cleared', async ({ page }) => {
  await withSettings(page, { mode: 'demo' })
  await page.goto('/shelters/')
  await page.getByText('Filters', { exact: true }).click()
  await pickOption(page.getByLabel('City'), 'Manila')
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
  await page.getByText('Filters', { exact: true }).click()
  await expect(page.getByText('Your location stays on this phone.')).toBeVisible()
  await page.getByRole('button', { name: 'Use my location' }).click()
  await expect(page.getByText('Distances from your location')).toBeVisible()
  await cards(page).first().getByRole('button', { name: 'See details' }).click()
  await expect(cards(page).first()).toContainText('Cagayan de Oro')
  expect(urls.filter((u) => u.includes('8.48123') || u.includes('124.63456'))).toEqual([])
  await page.getByRole('button', { name: 'Use my barangay' }).click()
  await expect(cards(page).first()).toContainText('0.4 km away')
  await expect(page.getByText('Distances from Brgy. Tumana, Marikina City')).toBeVisible()
})

test('refusing location explains itself and keeps the barangay', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (_ok, fail) => fail?.({ code: 1 } as GeolocationPositionError)
  })
  await withSettings(page)
  await page.goto('/shelters/')
  await page.getByText('Filters', { exact: true }).click()
  await page.getByRole('button', { name: 'Use my location' }).click()
  await expect(page.getByText('Could not get your location. Distances still use your barangay.')).toBeVisible()
  await expect(cards(page).first()).toContainText('0.4 km away')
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
  await savedForOffline(page)
  await page.goto('/shelters/')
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
  await savedForOffline(page)
  await page.goto('/shelters/')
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

  test('the page still works when the drawings cannot be downloaded', async ({ page }) => {
    await page.route('**/_next/static/**', async (route) => {
      const reply = await route.fetch()
      return (await reply.text()).includes('silong-art') ? route.abort() : route.fulfill({ response: reply })
    })
    await withSettings(page, { mode: 'demo' })
    for (const path of ['/', '/shelters/']) {
      await page.goto(path, { waitUntil: 'networkidle' })
      await expect(page.locator('.silong-art')).toHaveCount(0)
      await expect(page.getByText(path === '/' ? 'Stay inside.' : 'Nearest with space')).toBeVisible()
    }
    await expect(cards(page)).toHaveCount(14)
  })
})

test('the large center has space, even when a full one is nearer', async ({ page }) => {
  await withSettings(page, { mode: 'demo', barangayId: 'santolan' })
  await page.goto('/shelters/')
  await expect(page.getByText('Nearest with space')).toBeVisible()
  await expect(cards(page).first()).toContainText('Sample High School')
  // The exact count is only in the details: the bar and the word already say if there is space.
  await expect(page.locator('main')).not.toContainText('of 220 families')
  await cards(page).first().getByRole('button', { name: 'See details' }).click()
  await expect(cards(page).first()).toContainText('143 of 220 families')
  await expect(cards(page).nth(1)).toContainText('Full')
  await expect(page.locator('[data-part="person"]')).toHaveCount(7)
})

test('tapping a row opens its details', async ({ page }) => {
  await withSettings(page, { mode: 'demo' })
  await page.goto('/shelters/')
  const row = cards(page).filter({ hasText: 'Sample Covered Court' }).first()
  const button = row.getByRole('button', { name: /Sample Covered Court/ })
  await expect(button).toHaveAttribute('aria-expanded', 'false')
  await expect(row.getByText('Pets allowed')).toHaveCount(0)
  await button.click()
  await expect(button).toHaveAttribute('aria-expanded', 'true')
  await expect(row.getByText('Pets allowed')).toBeVisible()
  await expect(row).toContainText('Brgy. Tumana, Marikina City')
})

test('when every center shown is full, it says so', async ({ page }) => {
  await withSettings(page, { mode: 'demo' })
  await page.goto('/shelters/')
  await page.getByText('Filters', { exact: true }).click()
  await page.getByRole('radio', { name: 'Full', exact: true }).check()
  await expect(page.getByText('Nearest with space')).toHaveCount(0)
  await expect(page.getByText('All of these centers are full.')).toBeVisible()
  await expect(cards(page)).toHaveCount(3)
})

test('Ultra-Lite never loads drawings', async ({ page }) => {
  let drawings = 0
  page.on('response', async (r) => {
    if (/\.js/.test(r.url()) && (await r.text().catch(() => '')).includes('silong-art')) drawings++
  })
  await withSettings(page, { lite: true })
  for (const path of ['/', '/shelters/', '/reports/', '/safe/']) await page.goto(path, { waitUntil: 'networkidle' })
  expect(drawings).toBe(0)
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByLabel('Ultra-Lite').uncheck()
  await page.goto('/shelters/')
  await expect(page.locator('.silong-art').first()).toBeVisible()
  expect(drawings).toBeGreaterThan(0)
})

test('centers too far to walk to wait behind one tap, unless someone is searching', async ({ page }) => {
  await withSettings(page, { mode: 'demo' })
  await page.goto('/shelters/')
  const far = page.locator('details', { hasText: 'over 30 km away' })
  await expect(far.locator('article').first()).toBeHidden()
  await far.locator('summary').click()
  await expect(far.locator('article').first()).toBeVisible()
  await page.reload()
  await page.getByText('Filters', { exact: true }).click()
  await pickOption(page.getByLabel('City'), 'Cebu City')
  await expect(cards(page).first()).toBeVisible()
})

for (const lang of ['en', 'taglish', 'bisaya']) {
  test(`button labels stay on one line on the nearest center: ${lang}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await withSettings(page, { lang, mode: 'demo' })
    await page.goto('/shelters/')
    const buttons = cards(page).first().locator('.btn')
    await expect(buttons).toHaveCount(2)
    for (const box of await buttons.evaluateAll((all) => all.map((el) => el.getBoundingClientRect().height))) expect(box).toBeLessThan(56)
  })
}
