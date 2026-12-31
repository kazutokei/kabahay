import { expect, test } from '@playwright/test'
import { withSettings } from './helpers'

test('every tab opens offline after one visit, by link and by address', async ({ page, context }) => {
  await withSettings(page)
  await page.goto('/')
  await expect(page.getByText('Ready to use offline')).toBeVisible()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('status', { name: 'Offline' })).toBeVisible()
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
  await expect(page.getByRole('status', { name: 'Online' })).toBeVisible()
  await context.setOffline(true)
  await expect(page.getByRole('status', { name: 'Offline' })).toBeVisible()
  await context.setOffline(false)
  await expect(page.getByRole('status', { name: 'Online' })).toBeVisible()
})
