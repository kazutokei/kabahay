import { expect, test, type Page } from '@playwright/test'
import { savedForOffline, withSettings } from './helpers'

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
const CONFIRM = 'Call your barangay first. This app cannot see if a center is open or full.'

test('real centers show nearest first, say to call first, and credit their source', async ({ page }) => {
  await withSettings(page, { barangayId: 'bagong-silangan' })
  await page.goto('/shelters/')
  await expect(page.getByText('Nearest evacuation center')).toBeVisible()
  await expect(cards(page).first()).toContainText('Bagong Silangan Evacuation Center')
  await expect(cards(page).first()).toContainText('Quezon City')
  await expect(cards(page).first().getByText(CONFIRM)).toBeVisible()
  await expect(page.getByText('Distances from Brgy. Bagong Silangan, Quezon City')).toBeVisible()
  await expect(page.getByText(/List made by OpenStreetMap volunteers, copied \w+ \d+, 20\d\d/)).toBeVisible()
  await expect(page.getByRole('link', { name: '© OpenStreetMap contributors' })).toHaveAttribute('href', 'https://www.openstreetmap.org/copyright')
})

for (const mode of ['live', 'demo']) {
  test(`never says a real center is open, full or a sample: ${mode}`, async ({ page }) => {
    await withSettings(page, { mode })
    await page.goto('/shelters/')
    await page.getByText('Farther away').click()
    for (const card of await cards(page).all()) {
      const words = (await card.innerText()).replace(CONFIRM, '')
      expect(words).not.toMatch(/\b(open|full|space|sample|families)\b/i)
    }
    await expect(page.locator('[data-part="person"]')).toHaveCount(0)
  })
}

test('where no center is listed, it says so and never offers a far one as near', async ({ page }) => {
  await withSettings(page, { barangayId: 'lahug' })
  await page.goto('/shelters/')
  await expect(page.getByRole('heading', { name: 'No evacuation center is listed near you.' })).toBeVisible()
  await expect(page.getByText('This does not mean there is none.')).toBeVisible()
  await expect(page.getByText('Nearest evacuation center')).toHaveCount(0)
  await expect(cards(page)).toHaveCount(1)
  await expect(cards(page)).toBeHidden()
  await page.getByText('Farther away').click()
  await expect(cards(page)).toContainText('Cordova Evacuation Center')
  await expect(page.getByText(CONFIRM)).toBeVisible()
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
  await expect(cards(page).first()).toContainText('Multi Purpose Evacuation Center')
  // The map would ask for pictures of the barangay, which is on another island.
  await expect(page.getByRole('button', { name: 'Show map' })).toHaveCount(0)
  expect(urls.filter((u) => u.includes('8.48123') || u.includes('124.63456'))).toEqual([])
  await page.getByRole('button', { name: 'Use my barangay' }).click()
  await expect(cards(page).first()).toContainText('Hermogenes Bautista Elementary School')
  await expect(page.getByText('Distances from Brgy. Tumana, Marikina City')).toBeVisible()
})

test('refusing location explains itself and keeps the barangay', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (_ok, fail) => fail?.({ code: 1 } as GeolocationPositionError)
  })
  await withSettings(page)
  await page.goto('/shelters/')
  await page.getByRole('button', { name: 'Use my location' }).click()
  await expect(page.getByText('Could not get your location. Distances still use your barangay.')).toBeVisible()
  await expect(cards(page).first()).toContainText('Hermogenes Bautista Elementary School')
})

test('the map loads only when asked, and Ultra-Lite removes it', async ({ page }) => {
  const seen = await watchMap(page)
  await withSettings(page)
  await page.goto('/shelters/', { waitUntil: 'networkidle' })
  expect(seen).toEqual({ tiles: 0, code: 0 })
  await page.getByRole('button', { name: 'Show map' }).click()
  await expect(page.locator('.leaflet-container')).toBeVisible()
  await expect(page.locator('.leaflet-container').getByRole('link', { name: 'OpenStreetMap' })).toBeVisible()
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
  await expect(cards(page).first()).toContainText('Hermogenes Bautista')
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
  await expect(cards(page).first()).toContainText('Hermogenes Bautista')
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
    await expect(cards(page).first()).toContainText('Hermogenes Bautista')
    await page.unroute('**/_next/static/**')
    await page.getByRole('button', { name: 'Show map' }).click()
    await expect(page.locator('.leaflet-container')).toBeVisible()
  })

  test('the page still works when the drawings cannot be downloaded', async ({ page }) => {
    await page.route('**/_next/static/**', async (route) => {
      const reply = await route.fetch()
      return (await reply.text()).includes('kabahay-art') ? route.abort() : route.fulfill({ response: reply })
    })
    await withSettings(page, { mode: 'demo' })
    for (const path of ['/', '/shelters/']) {
      await page.goto(path, { waitUntil: 'networkidle' })
      await expect(page.locator('.kabahay-art')).toHaveCount(0)
      await expect(page.getByText(path === '/' ? 'Stay inside.' : 'Nearest evacuation center')).toBeVisible()
    }
    await expect(cards(page).first()).toContainText('Hermogenes Bautista')
  })
})

test('Ultra-Lite never loads drawings', async ({ page }) => {
  let drawings = 0
  page.on('response', async (r) => {
    if (/\.js/.test(r.url()) && (await r.text().catch(() => '')).includes('kabahay-art')) drawings++
  })
  await withSettings(page, { lite: true })
  for (const path of ['/', '/shelters/', '/reports/', '/safe/']) await page.goto(path, { waitUntil: 'networkidle' })
  expect(drawings).toBe(0)
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByLabel('Ultra-Lite').uncheck()
  await page.goto('/shelters/')
  await expect(page.locator('.kabahay-art').first()).toBeVisible()
  expect(drawings).toBeGreaterThan(0)
})

test('centers too far to walk to wait behind one tap', async ({ page }) => {
  await withSettings(page)
  await page.goto('/shelters/')
  const far = page.locator('details', { hasText: 'Farther away' })
  await expect(far.locator('article').first()).toBeHidden()
  await far.locator('summary').click()
  await expect(far.locator('article').first()).toBeVisible()
})
