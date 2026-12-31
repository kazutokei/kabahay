import { expect, test } from '@playwright/test'
import { withSettings } from './helpers'

// The Android app is these same pages inside Tauri, which adds this object to the window.
test.beforeEach(async ({ page }) => {
  await withSettings(page)
  await page.addInitScript(() => Object.assign(window, { __TAURI_INTERNALS__: {} }))
})

test('says it works offline without a service worker', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('Ready to use offline')).toBeVisible()
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0)
})

test('shows offline when the internet does not answer, even though the app files do', async ({ page }) => {
  await page.route('https://api.open-meteo.com/**', (route) => route.abort())
  await page.goto('/')
  await expect(page.locator('[data-tour="conn"]')).toContainText('Offline')
})

test('offers no card link while KaBahay has no public address', async ({ page }) => {
  await page.goto('/safe/')
  await page.getByRole('radio', { name: 'Safe at home' }).check()
  await page.getByLabel('Your name').fill('Ana')
  await page.getByRole('button', { name: 'Share how I am' }).click()
  await expect(page.locator('#safe-output')).toHaveValue(/Ana/)
  await expect(page.getByRole('button', { name: 'Copy message' })).toBeVisible()
  await expect(page.locator('a[href*="card.html"]')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /link/i })).toHaveCount(0)
})
