import { expect, type Locator, type Page } from '@playwright/test'

export const DEFAULTS = {
  barangayId: 'tumana', barangayChosen: true, lang: 'en', lite: false, theme: 'light', mode: 'live', bisayaOffered: false, agreed: '2026-12-31', tourDone: true,
}

/** After opening a page, wait for its code. Tests about not waiting use waitUntil: 'commit' (see slow-start.spec.ts). */
function waitUntilAwake(page: Page) {
  const goto = page.goto.bind(page)
  const reload = page.reload.bind(page)
  const awake = () => page.waitForFunction(() => !('__early' in window), undefined, { timeout: 10_000 }).catch(() => {})
  page.goto = async (url, options) => {
    const reply = await goto(url, options)
    if (options?.waitUntil !== 'commit') await awake()
    return reply
  }
  page.reload = async (options) => {
    const reply = await reload(options)
    await awake()
    return reply
  }
}

/** Start with saved settings. Later changes made in the app are kept across reloads. */
export async function withSettings(page: Page, patch: Partial<typeof DEFAULTS> = {}) {
  await page.addInitScript((s) => {
    if (!localStorage.getItem('kabahay.settings.v1')) localStorage.setItem('kabahay.settings.v1', JSON.stringify(s))
  }, { ...DEFAULTS, ...patch })
  await mockLiveReports(page, [])
  await mockSignals(page)
  waitUntilAwake(page)
}

/** How many reports have left the queue for the pretend server on this phone. Nothing on screen shows it. */
export const delivered = (page: Page) => page.evaluate(() => new Promise<number>((resolve) => {
  const open = indexedDB.open('kabahay')
  open.onsuccess = () => {
    const count = open.result.transaction('server').objectStore('server').count()
    count.onsuccess = () => {
      open.result.close()
      resolve(count.result)
    }
  }
}))

/** The storm signals file KaBahay publishes. By default it says PAGASA could not be checked. */
export const mockSignals = (page: Page, feed: object = { ok: false, bulletins: [] }) =>
  page.context().route('https://kazutokei.github.io/kabahay/signals.json', (route) => route.fulfill({
    headers: { 'access-control-allow-origin': '*' },
    json: { checkedAt: new Date().toISOString(), sourceUrl: 'https://www.pagasa.dost.gov.ph/tropical-cyclone/severe-weather-bulletin', ...feed },
  }))

export interface LiveReport { lat: number; lng: number; title: string; depth?: number }
/** MapaKalamidad's answer, written an hour ago. Tests never ask the real site. */
export const mockLiveReports = (page: Page, reports: LiveReport[]) =>
  page.context().route('https://data.mapakalamidad.ph/**', (route) => route.fulfill({
    headers: { 'access-control-allow-origin': '*' },
    json: { result: { features: reports.map(({ lat, lng, title, depth }, i) => ({
      type: 'Feature', geometry: { type: 'Point', coordinates: [lng, lat] },
      properties: { pkey: i + 1, created_at: new Date(Date.now() - 3_600_000).toISOString(), disaster_type: 'flood', title, report_data: { flood_depth: depth } },
    })) } },
  }))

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

/** Type a town into TownPicker and tap it. */
export async function pickTown(box: Locator, id: string) {
  await box.fill(id.split(',')[0])
  await box.page().locator(`[role="option"][data-value="${id}"]`).click()
  await expect(box).toHaveValue(id)
}
