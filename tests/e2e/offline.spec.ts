import { expect, test } from '@playwright/test'
import { statusLine, withSettings } from './helpers'

test('every tab opens offline after one visit, by link and by address', async ({ page, context }) => {
  await withSettings(page)
  await page.goto('/')
  await expect(page.getByText('Ready to use offline')).toBeVisible()
  await context.setOffline(true)
  await page.reload()
  await expect(statusLine(page)).toContainText('Offline')
  for (const name of ['Shelters', 'Reports', "I'm Safe"]) {
    await page.getByRole('link', { name, exact: true }).click()
    await expect(page.getByRole('link', { name, exact: true })).toHaveAttribute('aria-current', 'page')
  }
  for (const path of ['/shelters/', '/reports/', '/safe/', '/']) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  }
})

test('losing and regaining signal changes the status', async ({ page, context }) => {
  await withSettings(page)
  await page.goto('/')
  const panel = page.locator('[data-tour="conn"]')
  await expect(panel).toContainText('Online')
  await context.setOffline(true)
  await expect(panel).toContainText('Offline')
  await expect(statusLine(page)).toContainText('Offline')
  await context.setOffline(false)
  await expect(panel).toContainText('Online')
  await expect(statusLine(page)).toHaveCount(0)
})

test('the whole journey: load, lose signal, use every tab, report, reconnect, delivered once', async ({ page, context }) => {
  await withSettings(page, { barangayId: 'lahug' })
  await page.goto('/')
  await expect(page.getByText('Ready to use offline')).toBeVisible()
  await context.setOffline(true)
  for (const path of ['/shelters/', '/safe/', '/', '/reports/']) {
    await page.goto(path)
    await expect(statusLine(page)).toContainText('Offline')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  }
  await page.getByRole('button', { name: 'Report a problem' }).click()
  await page.getByRole('button', { name: 'Flood' }).click()
  await page.getByRole('radio', { name: /^Waist-deep/ }).check()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByLabel('Street or landmark').fill('Near the chapel')
  await page.getByLabel('Note (optional)').fill('Water is rising')
  await page.getByRole('button', { name: 'Save report' }).click()
  const mine = page.getByRole('article').filter({ hasText: 'Water is rising' })
  await expect(mine).toContainText('Queued: will send when online')
  await page.goto('/safe/')
  await context.setOffline(false)
  await expect(statusLine(page)).toHaveCount(0)
  await page.goto('/reports/')
  await expect(mine).toContainText('Synced (demo)')
  await expect(mine).toHaveCount(1)
  await page.reload()
  await expect(mine).toHaveCount(1)
  const delivered = await page.evaluate(() => new Promise<number>((resolve) => {
    const open = indexedDB.open('kabahay')
    open.onsuccess = () => {
      const count = open.result.transaction('server').objectStore('server').count()
      count.onsuccess = () => resolve(count.result)
    }
  }))
  expect(delivered).toBe(1)
})
