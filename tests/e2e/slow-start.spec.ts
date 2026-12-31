import { expect, test, type Page } from '@playwright/test'
import { withSettings } from './helpers'

/** Opens a page whose code is still on its way, as on a slow phone. Call the result to let the code arrive. */
async function openAsleep(page: Page, path: string) {
  let arrive = () => {}
  const code = new Promise<void>((done) => (arrive = done))
  await page.route('**/_next/static/chunks/*.js', async (route) => {
    await code
    await route.continue()
  })
  await withSettings(page)
  await page.goto(path, { waitUntil: 'commit' })
  return arrive
}
test.use({ serviceWorkers: 'block' })

test('what someone enters before the app is awake is kept', async ({ page }) => {
  const wake = await openAsleep(page, '/safe/')
  await page.getByRole('radio', { name: 'Safe at home' }).check()
  await page.getByRole('radio', { name: 'I need help' }).check()
  await page.getByLabel('Your name').fill('Ana')
  wake()
  // Shown only when the app itself knows that help is needed.
  await expect(page.getByText('KaBahay does not alert rescuers.')).toBeVisible()
  await expect(page.getByRole('radio', { name: 'I need help' })).toBeChecked()
  await expect(page.getByLabel('Your name')).toHaveValue('Ana')
  await page.getByRole('button', { name: 'Make a message to send' }).click()
  await expect(page.locator('#safe-output')).toHaveValue(/Ana/)
})

test('a report filter chosen before the app is awake is kept', async ({ page }) => {
  const wake = await openAsleep(page, '/reports/')
  await page.getByRole('radio', { name: 'Power' }).check()
  wake()
  await page.waitForFunction(() => !('__early' in window))
  await expect(page.getByRole('radio', { name: 'Power' })).toBeChecked()
})
