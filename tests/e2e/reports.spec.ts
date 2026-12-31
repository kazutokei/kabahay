import { expect, test, type Page } from '@playwright/test'
import { savedForOffline, statusLine, withSettings } from './helpers'

const cards = (page: Page) => page.getByRole('article')
const mine = (page: Page) => cards(page).filter({ hasText: 'Yours' })

async function writeReport(page: Page, summary = 'Knee-deep water on our street') {
  await page.getByRole('button', { name: 'Report a problem' }).click()
  const form = page.getByRole('form')
  await form.getByLabel('Barangay').selectOption('lahug')
  await form.getByRole('radio', { name: 'Flood' }).check()
  await form.getByRole('radio', { name: /^Knee-deep/ }).check()
  await form.getByLabel('Street or landmark').fill('Gorordo Ave')
  await form.getByLabel('What is happening?').fill(summary)
  await form.getByRole('button', { name: 'Save report' }).click()
}

test('a report written offline waits, survives a reload, and is delivered exactly once', async ({ page, context }) => {
  await withSettings(page)
  await savedForOffline(page)
  await page.goto('/reports/')
  await context.setOffline(true)
  await expect(statusLine(page)).toContainText('Offline')
  await writeReport(page)
  await expect(mine(page)).toContainText('Queued: will send when online')
  await expect(page.getByText('1 queued')).toBeVisible()
  await page.reload()
  await expect(mine(page)).toContainText('Queued: will send when online')
  await context.setOffline(false)
  await expect(mine(page)).toContainText('Synced (demo)')
  await expect(mine(page)).toHaveCount(1)
  await expect(page.getByText(/\d queued/)).toHaveCount(0)
  const delivered = await page.evaluate(() => new Promise<number>((resolve) => {
    const open = indexedDB.open('silong')
    open.onsuccess = () => {
      const count = open.result.transaction('server').objectStore('server').count()
      count.onsuccess = () => resolve(count.result)
    }
  }))
  expect(delivered).toBe(1)
})

test('says plainly that reports stay here, and where to send a real one', async ({ page }) => {
  await withSettings(page)
  await page.goto('/reports/')
  await expect(page.getByText('Demo sync. Reports stay on this device.')).toBeVisible()
  await expect(page.getByRole('link', { name: /MapaKalamidad/ })).toHaveAttribute('href', 'https://mapakalamidad.ph/')
  await expect(cards(page).first()).toBeVisible()
  for (const card of await cards(page).all()) await expect(card).toContainText('Sample')
})

test('mistakes are explained beside each field', async ({ page }) => {
  await withSettings(page)
  await page.goto('/reports/')
  await page.getByRole('button', { name: 'Report a problem' }).click()
  await expect(page.getByText('Do not include names, phone numbers')).toBeVisible()
  await page.getByRole('button', { name: 'Save report' }).click()
  await expect(page.getByText('Fill this in.')).toHaveCount(2)
  await expect(page.getByText('Choose a flood depth.')).toBeVisible()
  await expect(page.getByRole('radio', { name: /^Gutter-deep/ })).toBeFocused()
  await page.getByRole('radio', { name: /^Tire-deep/ }).check()
  await expect(page.getByRole('form')).toContainText('No vehicles can pass')
  await expect(mine(page)).toHaveCount(0)
})

test('filters combine', async ({ page }) => {
  await withSettings(page)
  await page.goto('/reports/')
  await page.getByLabel('Barangay').selectOption('lahug')
  await expect(cards(page)).toHaveCount(2)
  await page.getByRole('radio', { name: 'Power' }).check()
  await expect(cards(page)).toHaveCount(1)
  await page.getByRole('radio', { name: 'Water', exact: true }).check()
  await expect(page.getByText('No reports match these filters.')).toBeVisible()
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(cards(page).first()).toBeVisible()
})

test('old reports sit behind "Older", and votes can be changed', async ({ page }) => {
  await withSettings(page)
  await page.goto('/reports/')
  const older = page.getByText('Older reports (1)')
  const inOlder = page.locator('details article')
  await expect(inOlder).toBeHidden()
  await older.click()
  await expect(inOlder.getByText('Likely subsided')).toBeVisible()
  const card = cards(page).filter({ hasText: 'Riverside streets' })
  const still = card.getByRole('button', { name: /Still happening/ })
  const gone = card.getByRole('button', { name: /Subsided/ })
  await expect(still).toContainText('5')
  await still.click()
  await expect(still).toContainText('6')
  await expect(still).toHaveAttribute('aria-pressed', 'true')
  await gone.click()
  await expect(still).toContainText('5')
  await expect(gone).toContainText('1')
})

test('if saving fails, the text stays and the app says so', async ({ page }) => {
  await withSettings(page)
  await page.goto('/reports/')
  await expect(cards(page).first()).toBeVisible()
  await page.evaluate(() => {
    IDBObjectStore.prototype.add = () => { throw new DOMException('full', 'QuotaExceededError') }
  })
  await writeReport(page, 'Do not lose this')
  await expect(page.getByText('Your report was not saved.')).toBeVisible()
  await expect(page.getByLabel('What is happening?')).toHaveValue('Do not lose this')
  await expect(mine(page)).toHaveCount(0)
})

test('chest-deep floods show 911', async ({ page }) => {
  await withSettings(page, { mode: 'demo' })
  await page.goto('/reports/')
  const card = cards(page).filter({ hasText: 'Chest-deep or more' })
  await expect(card.getByRole('link', { name: 'Call 911' })).toHaveAttribute('href', 'tel:911')
})

test('a saved report is confirmed and shown, even if a filter would hide it', async ({ page }) => {
  await withSettings(page)
  await page.goto('/reports/')
  await page.getByRole('radio', { name: 'Power' }).check()
  await writeReport(page)
  await expect(page.getByText('Report saved.')).toBeFocused()
  await expect(mine(page)).toHaveCount(1)
})

test('two open tabs deliver one report once', async ({ page, context }) => {
  await withSettings(page)
  await savedForOffline(page)
  await page.goto('/reports/')
  const other = await context.newPage()
  await other.goto('/reports/')
  await context.setOffline(true)
  await expect(statusLine(page)).toContainText('Offline')
  await writeReport(page)
  await expect(mine(page)).toContainText('Queued: will send when online')
  await other.reload()
  await expect(mine(other)).toContainText('Queued: will send when online')
  await context.setOffline(false)
  for (const tab of [page, other]) {
    await tab.reload()
    await expect(mine(tab)).toContainText('Synced (demo)')
    await expect(mine(tab)).toHaveCount(1)
  }
})

test('category tabs filter the list', async ({ page }) => {
  await withSettings(page)
  await page.goto('/reports/')
  await expect(page.getByRole('radio', { name: 'All' })).toBeChecked()
  await page.getByRole('radio', { name: 'Power' }).check()
  await expect(cards(page)).toHaveCount(2)
  for (const row of await cards(page).all()) await expect(row.getByRole('heading')).toHaveText('Power')
})

test('Report a problem is always in reach and covers nothing', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await withSettings(page, { mode: 'demo' })
  await page.goto('/reports/')
  await expect(cards(page).first()).toBeVisible()
  const button = page.getByRole('button', { name: 'Report a problem' })
  await expect(button).toBeInViewport({ ratio: 1 })
  await page.getByText('Older reports (1)').click()
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await expect(button).toBeInViewport({ ratio: 1 })
  const last = (await cards(page).last().getByRole('button', { name: /Subsided/ }).boundingBox())!
  const report = (await button.boundingBox())!
  const tabs = (await page.getByRole('navigation').boundingBox())!
  expect(last.y + last.height).toBeLessThanOrEqual(report.y)
  expect(report.y + report.height).toBeLessThanOrEqual(tabs.y)
})

test('a row says whose it is and how high the water is', async ({ page }) => {
  await withSettings(page)
  await page.goto('/reports/')
  const row = cards(page).filter({ hasText: 'Creekside homes' })
  await expect(row).toContainText('Sample')
  await expect(row).toContainText('Knee-deep')
  await expect(row).toContainText('Not passable to light vehicles')
  await expect(row.locator('[data-part="water"]')).toHaveCount(1)
})
