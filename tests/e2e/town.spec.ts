import { expect, test } from '@playwright/test'
import { mockSignals, pickTown, savedForOffline, withSettings } from './helpers'

const FRESH = { bisayaOffered: true, agreed: '', tourDone: true }
const box = 'City or town'

test('a new person anywhere types their town, adds a barangay, and it reaches their message', async ({ page }) => {
  const weather: URL[] = []
  await page.route('https://api.open-meteo.com/**', (route) => { weather.push(new URL(route.request().url())); return route.abort() })
  await page.goto('/')
  await page.getByRole('button', { name: 'Come in English' }).click()
  await expect(page.getByLabel('Barangay (optional)')).toHaveCount(0)
  await pickTown(page.getByRole('combobox', { name: box }), 'Tacloban City, Leyte')
  await page.getByLabel('Barangay (optional)').fill('Brgy. San Jose')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Agree and start' }).click()
  await expect(page.getByRole('button', { name: 'San Jose, Tacloban City. Change', includeHidden: true })).toBeVisible()
  await expect.poll(() => weather.length).toBeGreaterThan(0)
  expect(Number(weather[0].searchParams.get('latitude'))).toBeCloseTo(11.24, 1)
  await page.keyboard.press('Escape')
  await page.goto('/safe/')
  await page.getByRole('radio', { name: 'Safe at home' }).check()
  await page.locator('#safe-name').fill('Ana')
  await page.locator('main button[type="submit"]').click()
  await expect(page.locator('#safe-output')).toHaveValue(/Brgy\. San Jose, Tacloban City/)
})

test('"Use my location" works offline, never leaves the phone, and lets the person choose', async ({ page, context }) => {
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation({ latitude: 7.06443, longitude: 125.60789 })
  const urls: string[] = []
  page.on('request', (r) => urls.push(r.url() + (r.postData() ?? '')))
  await withSettings(page)
  await savedForOffline(page)
  await context.setOffline(true)
  await page.getByRole('button', { name: 'Tumana, Marikina City. Change' }).click()
  await page.locator('#settings').getByRole('button', { name: 'Use my location' }).click()
  await expect(page.getByText('Closest to you. Tap your town.')).toBeVisible()
  const options = page.getByRole('option')
  await expect(options).toHaveCount(4)
  await expect(options.first()).toContainText('Davao City, Davao del Sur')
  // Nothing changes until a town is tapped.
  await expect(page.getByRole('button', { name: 'Tumana, Marikina City. Change' })).toBeVisible()
  await options.first().click()
  await expect(page.getByRole('button', { name: 'Davao City, Davao del Sur. Change' })).toBeVisible()
  await context.setOffline(false)
  await page.waitForTimeout(500)
  expect(urls.filter((u) => u.includes('7.0644') || u.includes('125.6078'))).toEqual([])
})

test('refusing location says to type instead', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (_ok, fail) => fail?.({ code: 1 } as GeolocationPositionError)
  })
  await withSettings(page, FRESH)
  await page.goto('/')
  await page.getByRole('button', { name: 'Come in English' }).click()
  await page.getByRole('button', { name: 'Use my location' }).click()
  await expect(page.getByText('Could not get your location. Type your town instead.')).toBeVisible()
})

test('the town box works with only a keyboard, and leaving it half typed changes nothing', async ({ page }) => {
  await withSettings(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Tumana, Marikina City. Change' }).click()
  const town = page.getByRole('combobox', { name: box })
  await expect(town).toBeFocused()
  await page.keyboard.type('naga city')
  await expect(page.getByRole('option').nth(0)).toHaveText('Naga City, Camarines Sur')
  await expect(page.getByRole('option').nth(1)).toHaveText('Naga City, Cebu')
  await page.keyboard.press('Escape')
  await expect(town).toHaveValue('Marikina City, Metro Manila')
  await town.fill('zzzz')
  await expect(page.getByText('No town with that name. Check the spelling.')).toBeVisible()
  // Past the location button, which belongs to the same box.
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(town).toHaveValue('Marikina City, Metro Manila')
  await town.fill('naga city')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(town).toHaveValue('Naga City, Cebu')
  await expect(page.getByLabel('Barangay (optional)')).toHaveValue('')
})

test('Home shows the signal PAGASA raised for this town, and is honest when it cannot tell', async ({ page }) => {
  const bulletin = {
    cyclone: 'Typhoon Test', bulletinNumber: 'Tropical Cyclone Bulletin #5', issuedAt: new Date().toISOString(), sourceUrl: 'https://www.pagasa.dost.gov.ph/',
    signals: [{ level: 3, areas: ['the northern portion of Quezon (Infanta, Real, General Nakar)'] }, { level: 1, areas: ['Metro Manila'] }],
  }
  await withSettings(page)
  await mockSignals(page, { ok: true, bulletins: [bulletin] })
  await page.goto('/')
  await expect(page.getByText('Signal #1', { exact: false }).first()).toBeVisible()
  const change = async (id: string) => {
    await page.locator('header .head-name').last().click()
    await pickTown(page.getByRole('combobox', { name: box }), id)
    await page.getByRole('button', { name: 'Close settings' }).click()
  }
  await change('Infanta, Quezon')
  await expect(page.getByText('Signal #3', { exact: false }).first()).toBeVisible()
  await change('Lucena City, Quezon')
  await expect(page.getByText(/Signal #\d/)).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('There may be a storm signal.')
  await expect(page.getByText(/cannot tell if Lucena City, Quezon is included/)).toBeVisible()
  await expect(page.getByText(/No active storm signal/)).toHaveCount(0)
  await change('Davao City, Davao del Sur')
  await expect(page.getByText(/No active storm signal for Davao City, Davao del Sur/)).toBeVisible()
})
