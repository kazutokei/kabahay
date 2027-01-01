import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { DEFAULTS, mockSignals, withSettings } from './helpers'
import { mockWeather } from './weather-mock'

const TABS = ['/', '/shelters/', '/reports/', '/safe/']
const LOOKS: Record<string, Partial<typeof DEFAULTS>> = {
  light: {},
  dark: { theme: 'dark' },
  'Ultra-Lite': { lite: true },
  'light demo': { mode: 'demo' },
  'dark demo': { theme: 'dark', mode: 'demo' },
}

async function problems(page: Page) {
  // At the end of the page the floating button rests below everything. Whether it hides things before that is tested on its own.
  if (await page.locator('.in-reach').count()) await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  // A color halfway through its change is not the color people read.
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.finished.catch(() => {}))))
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  return violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')} (${n.any[0]?.message ?? v.help})`))
}

for (const [look, settings] of Object.entries(LOOKS)) {
  test(`WCAG AA: every tab, ${look}`, async ({ page }) => {
    test.setTimeout(45_000) // four full checks, and the first ones run while the browsers start
    await withSettings(page, settings)
    for (const path of TABS) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      if (path === '/shelters/') await expect(page.getByRole('article').first()).toBeVisible()
      expect(await problems(page), path).toEqual([])
    }
  })
}

for (const theme of ['light', 'dark']) {
  test(`WCAG AA: opened panels and forms, ${theme}`, async ({ page }) => {
    await withSettings(page, { theme })
    await page.goto('/')
    await page.getByRole('link', { name: /^Go-bag/ }).click()
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
    await expect(page.getByLabel('Ultra-Lite')).toBeVisible()
    expect(await problems(page), 'settings and go-bag').toEqual([])
    await page.goto('/shelters/')
    await page.getByText('Farther away').click()
    expect(await problems(page), 'every center').toEqual([])
    await page.goto('/reports/')
    await page.getByRole('button', { name: 'Report a problem' }).click()
    expect(await problems(page), 'kind of problem').toEqual([])
    await page.getByRole('button', { name: 'Flood' }).click()
    await page.getByRole('button', { name: 'Next' }).click()
    await expect(page.getByText('Choose a flood depth.')).toBeVisible()
    expect(await problems(page), 'depth with an error').toEqual([])
    await page.getByRole('radio', { name: /^Chest-deep/ }).check()
    expect(await problems(page), 'chest-deep').toEqual([])
    await page.getByRole('button', { name: 'Next' }).click()
    await page.getByRole('button', { name: 'Save report' }).click()
    await expect(page.getByText('Fill this in.')).toBeVisible()
    expect(await problems(page), 'place with an error').toEqual([])
    await page.goto('/safe/')
    await page.getByRole('button', { name: 'Share how I am' }).click()
    await page.getByText('Add more').click()
    expect(await problems(page), 'check-in with an error').toEqual([])
    await page.getByLabel('Your name').fill('Ana')
    for (const [status, button] of [['Safe at home', 'Share how I am'], ['I need help', 'Make a message to send']]) {
      await page.getByRole('radio', { name: status }).check()
      expect(await problems(page), `${status} chosen`).toEqual([])
      await page.getByRole('button', { name: button }).click()
      await expect(page.getByRole('button', { name: 'Copy message' })).toBeVisible()
      expect(await problems(page), status).toEqual([])
      await page.getByRole('button', { name: 'Edit', exact: true }).click()
    }
  })
}

// axe cannot judge words over a drawing, so this looks at the real pixels behind them.
async function worstContrast(page: Page, words: Locator) {
  // Every color used in the words is checked, then all of them are hidden so only the background is left.
  const colors = await words.evaluate((el) => {
    const all = [el, ...el.querySelectorAll<HTMLElement>('*')] as HTMLElement[]
    const used = new Set(all.map((e) => getComputedStyle(e).color))
    for (const e of all) e.style.color = 'transparent'
    return [...used]
  })
  const picture = (await words.screenshot()).toString('base64')
  return page.evaluate(async ({ picture, colors }) => {
    const image = new Image()
    image.src = `data:image/png;base64,${picture}`
    await image.decode()
    const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height })
    const pen = canvas.getContext('2d')!
    pen.drawImage(image, 0, 0)
    const { data } = pen.getImageData(0, 0, image.width, image.height)
    const light = (rgb: ArrayLike<number>, at = 0) => [0.2126, 0.7152, 0.0722].reduce((sum, w, i) => {
      const c = rgb[at + i] / 255
      return sum + w * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
    }, 0)
    const texts = colors.map((color) => light(color.match(/[\d.]+/g)!.map(Number)))
    let lowest = 21
    for (let i = 0; i < data.length; i += 4) {
      const behind = light(data, i)
      for (const text of texts) lowest = Math.min(lowest, (Math.max(text, behind) + 0.05) / (Math.min(text, behind) + 0.05))
    }
    return lowest
  }, { picture, colors })
}

const SKIES: [name: string, hour: number, rain: number][] = [
  ['clear day', 14, 0], ['clear night', 21, 0], ['cloudy day', 14, 8], ['cloudy night', 21, 8], ['rain, day', 14, 16], ['rain, night', 21, 16], ['storm', 14, 31],
]
for (const [name, hour, rain] of SKIES) {
  test(`the headline can be read over the sky: ${name}`, async ({ page }) => {
    const now = Date.UTC(2026, 11, 31, hour - 8, 15)
    await page.setViewportSize({ width: 360, height: 640 })
    await withSettings(page, { lang: 'taglish' })
    await page.clock.install({ time: now })
    await mockWeather(page, now, [rain, ...Array(20).fill(rain > 0 ? 1 : 0)])
    await page.goto('/')
    // The sky and the words change color when the forecast arrives, so measuring must wait for it.
    await expect(page.locator('h1')).not.toHaveText('Tinitingnan ang weather…')
    await expect(page.locator('.kabahay-art')).toHaveCount(1)
    expect(await worstContrast(page, page.locator('[data-tour="now"]'))).toBeGreaterThanOrEqual(4.5)
  })
}

for (const level of [2, 4]) {
  test(`the headline can be read over the sky: Signal #${level}`, async ({ page }) => {
    const now = Date.UTC(2026, 11, 31, 6, 15)
    await page.setViewportSize({ width: 360, height: 640 })
    await withSettings(page, { lang: 'taglish' })
    await mockSignals(page, { ok: true, checkedAt: new Date(now).toISOString(), bulletins: [{ cyclone: 'Typhoon Test', bulletinNumber: '#1', issuedAt: new Date(now).toISOString(), sourceUrl: 'https://www.pagasa.dost.gov.ph/', signals: [{ level, areas: ['Metro Manila'] }] }] })
    await page.clock.install({ time: now })
    await mockWeather(page, now, Array(20).fill(0))
    await page.goto('/')
    await expect(page.locator('h1')).toContainText('Signal #')
    await expect(page.locator('.kabahay-art')).toHaveCount(1)
    expect(await worstContrast(page, page.locator('[data-tour="now"]'))).toBeGreaterThanOrEqual(4.5)
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  })
}

for (const [lang, width] of [['taglish', 360], ['en', 700], ['en', 1280]] as const) {
  test(`the welcome words can be read over the night sky: ${lang}, ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 })
    await withSettings(page, { lang, agreed: '' })
    await page.goto('/')
    await expect(page.locator('.kabahay-art')).toHaveCount(1)
    await expect(page.locator('.opening')).toHaveCount(0)
    expect(await worstContrast(page, page.locator('[data-welcome]'))).toBeGreaterThanOrEqual(4.5)
    await page.locator('.door').nth(lang === 'en' ? 0 : 1).click()
    await page.waitForTimeout(700)
    expect(await worstContrast(page, page.locator('[data-welcome]'))).toBeGreaterThanOrEqual(4.5)
    await page.locator('main form [type="submit"]').click()
    await page.waitForTimeout(700)
    expect(await worstContrast(page, page.locator('[data-welcome]'))).toBeGreaterThanOrEqual(4.5)
  })
}

for (const path of ['/reports/', '/safe/']) {
  test(`the floating button never hides what the keyboard is on: ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 })
    await withSettings(page)
    await page.goto(path)
    await expect(page.locator('.in-reach')).toBeVisible()
    if (path === '/safe/') await page.getByText('Add more').click()
    await page.evaluate(() => { window.scrollTo(0, 0); (document.activeElement as HTMLElement | null)?.blur() })
    const hidden: string[] = []
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press('Tab')
      const covered = await page.evaluate(() => {
        const el = document.activeElement
        const bar = document.querySelector('.in-reach')!
        if (!el || el === document.body || el === bar || el.closest('nav, header')) return null
        const a = el.getBoundingClientRect()
        const b = bar.getBoundingClientRect()
        const overlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
        return overlap > 1 ? `${el.tagName} ${el.id || el.textContent?.slice(0, 30)} by ${Math.round(overlap)}px` : null
      })
      if (covered) hidden.push(covered)
    }
    expect(hidden).toEqual([])
  })
}

for (const theme of ['light', 'dark']) {
  test(`WCAG AA: people to text, ${theme}`, async ({ page }) => {
    await withSettings(page, { theme })
    await page.addInitScript(() => localStorage.setItem('kabahay.people.v1', JSON.stringify([{ name: 'Mama', phone: '+639171234567' }])))
    await page.goto('/safe/')
    await page.getByRole('tab', { name: 'My people' }).click()
    await page.getByRole('button', { name: 'Add someone to text' }).click()
    await page.getByRole('button', { name: 'Save person' }).click()
    expect(await problems(page), 'adding, with errors').toEqual([])
    await page.getByRole('button', { name: 'Cancel' }).click()
    await page.getByRole('button', { name: 'Remove Mama' }).click()
    expect(await problems(page), 'removed, with undo').toEqual([])
    await page.getByRole('button', { name: 'Undo' }).click()
    await page.getByRole('tab', { name: 'Send update' }).click()
    await page.getByRole('radio', { name: 'Safe at home' }).check()
    await page.getByLabel('Your name').fill('Kent')
    await page.getByRole('button', { name: 'Share how I am' }).click()
    await expect(page.getByRole('link', { name: 'Text Mama' })).toBeVisible()
    expect(await problems(page), 'text buttons').toEqual([])
  })
}
