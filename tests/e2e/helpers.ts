import type { Page } from '@playwright/test'

export const DEFAULTS = {
  barangayId: 'tumana', barangayChosen: true, lang: 'en', lite: false, theme: 'light', mode: 'live', bisayaOffered: false, agreed: '2026-12-31', tourDone: true,
}

/** Start with saved settings. Later changes made in the app are kept across reloads. */
export async function withSettings(page: Page, patch: Partial<typeof DEFAULTS> = {}) {
  await page.addInitScript((s) => {
    if (!localStorage.getItem('silong.settings.v1')) localStorage.setItem('silong.settings.v1', JSON.stringify(s))
  }, { ...DEFAULTS, ...patch })
}
