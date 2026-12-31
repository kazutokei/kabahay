import { expect, type Locator, type Page } from '@playwright/test'

export const DEFAULTS = {
  barangayId: 'tumana', barangayChosen: true, lang: 'en', lite: false, theme: 'light', mode: 'live', bisayaOffered: false, agreed: '2026-12-31', tourDone: true,
}

/** Start with saved settings. Later changes made in the app are kept across reloads. */
export async function withSettings(page: Page, patch: Partial<typeof DEFAULTS> = {}) {
  await page.addInitScript((s) => {
    if (!localStorage.getItem('silong.settings.v1')) localStorage.setItem('silong.settings.v1', JSON.stringify(s))
  }, { ...DEFAULTS, ...patch })
}

/** Pick an option from SelectMenu (or native <select> in Ultra-Lite). */
export async function pickOption(trigger: Locator, value: string) {
  const tag = await trigger.evaluate((el) => el.tagName)
  if (tag === 'SELECT') return trigger.selectOption(value)
  await trigger.click()
  const listId = await trigger.getAttribute('aria-controls')
  await trigger.page().locator(`#${listId} [role="option"][data-value="${value}"]`).click()
}

/** Home is where the app says it can open offline. */
export async function savedForOffline(page: Page) {
  await page.goto('/')
  await expect(page.getByText(/^(Ready to use offline|Magamit na bisan offline)$/)).toBeVisible()
}

/** The line under the header, shown on any tab when something is wrong with the signal. */
export const statusLine = (page: Page) => page.locator('[data-status-line]')
