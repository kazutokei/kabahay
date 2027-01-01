import { expect, test } from '@playwright/test'
import { FEEDBACK_URL } from '../../src/lib/feedback'
import { withSettings } from './helpers'

test('Settings says this is a beta and where to send feedback', async ({ page }) => {
  await withSettings(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'KaBahay Beta' })).toBeVisible()
  await expect(page.getByText('Follow PAGASA and your barangay first.')).toBeVisible()
  const feedback = page.getByRole('link', { name: 'Send feedback' })
  // No dead button while there is no form.
  if (!FEEDBACK_URL) return expect(feedback).toHaveCount(0)
  expect(FEEDBACK_URL).toMatch(/^https:\/\/(forms\.gle|docs\.google\.com\/forms)\//)
  await expect(feedback).toHaveAttribute('href', FEEDBACK_URL)
  await expect(feedback).toHaveAttribute('target', '_blank')
})
