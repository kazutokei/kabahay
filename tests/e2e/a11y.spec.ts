import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { DEFAULTS, withSettings } from './helpers'

const TABS = ['/', '/shelters/', '/reports/', '/safe/']
const LOOKS: Record<string, Partial<typeof DEFAULTS>> = {
  light: {},
  dark: { theme: 'dark' },
  'Ultra-Lite': { lite: true },
  'light demo': { mode: 'demo' },
  'dark demo': { theme: 'dark', mode: 'demo' },
}

async function problems(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  return violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')} (${n.any[0]?.message ?? v.help})`))
}

for (const [look, settings] of Object.entries(LOOKS)) {
  test(`WCAG AA: every tab, ${look}`, async ({ page }) => {
    await withSettings(page, settings)
    for (const path of TABS) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      if (path === '/shelters/' || path === '/reports/') await expect(page.getByRole('article').first()).toBeVisible()
      expect(await problems(page), path).toEqual([])
    }
  })
}

for (const theme of ['light', 'dark']) {
  test(`WCAG AA: opened panels and forms, ${theme}`, async ({ page }) => {
    await withSettings(page, { theme })
    await page.goto('/')
    await page.getByText('Go-bag').click()
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
    await expect(page.getByLabel('Ultra-Lite')).toBeVisible()
    expect(await problems(page), 'settings and go-bag').toEqual([])
    await page.goto('/shelters/')
    await page.getByText('Filters', { exact: true }).click()
    expect(await problems(page), 'filters').toEqual([])
    await page.goto('/reports/')
    await page.getByRole('button', { name: 'Report a problem' }).click()
    await page.getByRole('button', { name: 'Save report' }).click()
    await expect(page.getByText('Choose a flood depth.')).toBeVisible()
    expect(await problems(page), 'report form with errors').toEqual([])
    await page.getByRole('radio', { name: /^Chest-deep/ }).check()
    expect(await problems(page), 'chest-deep').toEqual([])
    await page.goto('/safe/')
    await page.getByLabel('Your name').fill('Ana')
    for (const status of ['Safe at home', 'I need help']) {
      await page.getByRole('radio', { name: status }).check()
      await page.getByRole('button', { name: 'Create message' }).click()
      await expect(page.getByRole('button', { name: 'Copy message' })).toBeVisible()
      expect(await problems(page), status).toEqual([])
      await page.getByRole('button', { name: 'Edit', exact: true }).click()
    }
  })
}
