import { expect, test, type Page } from '@playwright/test'
import { bisaya } from '../../src/lib/i18n/bisaya'
import { en } from '../../src/lib/i18n/en'
import { withSettings } from './helpers'
import { mockWeather } from './weather-mock'

// Bisaya lines nobody has approved yet show in English. Putting them on the page here shows whether they will fit.
const DRAFTS = Object.entries(bisaya)
  .filter(([, line]) => !line.reviewed)
  .map(([key, line]) => [en[key as keyof typeof en], line.text] as const)
  .sort(([a], [b]) => b.length - a.length)

/** Words that stick out of their box, their picture or the screen. */
const cutOff = (page: Page, drafts: typeof DRAFTS) => page.evaluate((drafts) => {
  const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const swaps = drafts.map(([from, to]) => {
    const names = [...from.matchAll(/\{(\w+)\}/g)].map((m) => m[1])
    return { find: new RegExp(`^${from.split(/\{\w+\}/).map(escape).join('(.+?)')}$`), names, to }
  })
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  const nodes: Text[] = []
  while (walker.nextNode()) nodes.push(walker.currentNode as Text)
  let swapped = 0
  for (const node of nodes) {
    const text = node.data.trim()
    for (const { find, names, to } of swaps) {
      const found = find.exec(text)
      if (!found) continue
      node.data = node.data.replace(text, () => to.replace(/\{(\w+)\}/g, (_, name) => found[names.indexOf(name) + 1] ?? ''))
      swapped++
      break
    }
  }
  const problems: string[] = []
  const wide = document.documentElement.clientWidth
  if (document.documentElement.scrollWidth > wide) problems.push(`page scrolls sideways: ${document.documentElement.scrollWidth}`)
  for (const node of nodes) {
    const el = node.parentElement
    if (!node.data.trim() || !el?.checkVisibility({ visibilityProperty: true }) || el.closest('.sr-only, script, style, option, svg, textarea')) continue
    const range = document.createRange()
    range.selectNodeContents(node)
    const words = range.getBoundingClientRect()
    if (!words.width) continue
    let box: Element = el
    while (getComputedStyle(box).display === 'inline' && box.parentElement) box = box.parentElement
    const own = box.getBoundingClientRect()
    if (words.left < own.left - 1 || words.right > own.right + 1 || words.left < 0 || words.right > wide)
      problems.push(`sideways: ${node.data.trim()}`)
    for (let up: Element | null = box; up && up !== document.body; up = up.parentElement) {
      if (getComputedStyle(up).overflowY === 'visible') continue
      const clip = up.getBoundingClientRect()
      if (words.top < clip.top - 1 || words.bottom > clip.bottom + 1) problems.push(`up or down: ${node.data.trim()}`)
    }
  }
  return { problems, swapped }
}, drafts)

for (const lang of ['en', 'taglish', 'bisaya'] as const) {
  const drafts = lang === 'bisaya' ? DRAFTS : []
  const fits = async (page: Page, what: string) => {
    const { problems, swapped } = await cutOff(page, drafts)
    expect(problems, what).toEqual([])
    if (drafts.length) expect(swapped, `${what} has no drafts on it`).toBeGreaterThan(0)
  }
  // A phone's own lettering is a different width, so both are checked.
  for (const lite of [false, true]) {
    test(`nothing is cut off: ${lang}${lite ? ', Ultra-Lite' : ''}`, async ({ page }) => {
      test.setTimeout(45_000)
      const now = Date.UTC(2026, 11, 31, 6, 15)
      await page.setViewportSize({ width: 360, height: 740 })
      await page.clock.install({ time: now })
      await mockWeather(page, now, Array(20).fill(0))
      await withSettings(page, { lang, lite, agreed: '' })
      await page.goto('/')
      await fits(page, 'first launch')
      await page.evaluate(() => {
        const key = 'silong.settings.v1'
        localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), agreed: '2026-12-31' }))
      })
      for (const path of ['/', '/shelters/', '/reports/', '/safe/']) {
        await page.goto(path)
        await page.waitForTimeout(400)
        await page.locator('summary').evaluateAll((all) => all.forEach((s) => ((s.parentElement as HTMLDetailsElement).open = true)))
        await page.locator('header button[aria-expanded]').click()
        await fits(page, path)
      }
      await page.goto('/reports/')
      await page.locator('.in-reach').click()
      await fits(page, 'kind of problem')
      await page.locator('main button.choice').first().click()
      await fits(page, 'flood depth')
      await page.goto('/safe/')
      await page.locator('#safe-name').fill('Maria Clara Dela Cruz')
      for (const n of [0, 1, 2, 3]) {
        await page.locator('.choice input').nth(n).check()
        if (n === 1) await page.locator('#safe-place').fill('Ateneo de Manila University')
        await fits(page, `choice ${n + 1}`)
        await page.locator('main button[type="submit"]').click()
        await expect(page.locator('#safe-output')).toBeVisible()
        await fits(page, `message ${n + 1}`)
        await page.goto('/safe/')
      }
    })
  }
  test(`every home headline fits: ${lang}`, async ({ browser }) => {
    test.setTimeout(45_000)
    const now = Date.UTC(2026, 11, 31, 6, 15)
    const seen = new Set<string>()
    for (const { rain = 0, wind = 18, mode = 'live' } of [{ rain: 8 }, { rain: 16 }, { rain: 31 }, { wind: 50 }, { mode: 'demo' }, {}]) {
      const page = await browser.newPage({ viewport: { width: 360, height: 740 }, baseURL: 'http://localhost:4173' })
      await page.clock.install({ time: now })
      await mockWeather(page, now, Array(20).fill(rain), wind)
      await withSettings(page, { lang, mode })
      await page.goto('/')
      await page.waitForTimeout(500)
      seen.add((await page.locator('main h1').textContent())!)
      await fits(page, JSON.stringify({ rain, wind, mode }))
      await page.close()
    }
    expect(seen.size).toBe(6)
  })
}
