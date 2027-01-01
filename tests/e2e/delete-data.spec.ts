import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { withSettings } from './helpers'

for (const theme of ['light', 'dark'] as const) {
  for (const lang of ['en', 'taglish', 'bisaya'] as const) {
    test(`Delete my data stands apart from the policy links, ${lang} ${theme}`, async ({ page }) => {
      await withSettings(page, { theme, lang })
      await page.setViewportSize({ width: 320, height: 700 })
      await page.goto('/')
      await page.locator('button[aria-controls="settings"], button[aria-expanded]').first().click()
      const settings = page.locator('#settings')
      const remove = settings.locator('button[aria-describedby="delete-hint"]')
      const privacy = settings.getByRole('link', { name: 'Privacy Policy' })
      const box = (await remove.boundingBox())!
      expect(box.height).toBeGreaterThanOrEqual(44)
      expect((await privacy.boundingBox())!.y - (box.y + box.height)).toBeGreaterThanOrEqual(24)
      await remove.click()
      await expect(settings.getByRole('alert')).toBeVisible()
      await page.waitForTimeout(400)
      expect((await new AxeBuilder({ page }).include('#settings').analyze()).violations).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    })
  }
}

test('Cancel keeps everything and returns to the delete button', async ({ page }) => {
  await withSettings(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  const remove = page.getByRole('button', { name: 'Delete my data' })
  await remove.click()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByRole('button', { name: 'Yes, delete everything' })).toHaveCount(0)
  await expect(remove).toBeFocused()
  expect(await page.evaluate(() => localStorage.getItem('kabahay.settings.v1'))).not.toBeNull()
})
