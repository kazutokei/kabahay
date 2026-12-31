import { expect, test } from '@playwright/test'
import { t, type Lang } from '../../src/lib/i18n'
import { withSettings } from './helpers'

for (const lang of ['en', 'taglish', 'bisaya'] as Lang[]) {
  test(`demo, sample and call-first labels show in ${lang}`, async ({ page }) => {
    await withSettings(page, { lang, mode: 'demo', bisayaOffered: true })
    for (const path of ['/', '/shelters/', '/reports/', '/safe/']) {
      await page.goto(path)
      await expect(page.getByText(t(lang, 'demo.banner')).first(), path).toBeVisible()
    }
    await page.goto('/shelters/')
    await expect(page.getByText(t(lang, 'shelter.confirm')).first()).toBeVisible()
    await page.goto('/reports/')
    await expect(page.getByText(t(lang, 'report.local')).first()).toBeVisible()
    await expect(page.getByRole('article').first()).toContainText(t(lang, 'report.sample'))
  })
}
