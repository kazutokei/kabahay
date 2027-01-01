import { expect, test, type Page } from '@playwright/test'
import { pickTown, withSettings } from './helpers'
import { mockWeather } from './weather-mock'

/** Words that stick out of their box, their picture or the screen. */
const cutOff = (page: Page) => page.evaluate(() => {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  const nodes: Text[] = []
  while (walker.nextNode()) nodes.push(walker.currentNode as Text)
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
  return problems
})

for (const lang of ['en', 'taglish', 'bisaya'] as const) {
  const fits = async (page: Page, what: string) => {
    expect(await cutOff(page), what).toEqual([])
  }
  // A phone's own lettering is a different width, so both are checked.
  for (const lite of [false, true]) {
    test(`nothing is cut off: ${lang}${lite ? ', Ultra-Lite' : ''}`, async ({ page }) => {
      test.setTimeout(45_000)
      const now = Date.UTC(2026, 11, 31, 6, 15)
      await page.setViewportSize({ width: 360, height: 740 })
      await page.clock.install({ time: now })
      await mockWeather(page, now, Array(20).fill(0))
      await withSettings(page, { lang, lite, agreed: '', barangayChosen: false })
      await page.goto('/')
      await expect(page.locator('.opening')).toHaveCount(0)
      await fits(page, 'first launch')
      await page.locator('.door').nth(['en', 'taglish', 'bisaya'].indexOf(lang)).click()
      await page.locator('main form [type="submit"]').click()
      await page.waitForTimeout(500)
      await fits(page, 'where is home, with its error')
      await pickTown(page.locator('#setup-place'), 'Manila, Metro Manila')
      await page.locator('main form [type="submit"]').click()
      await page.waitForTimeout(500)
      await fits(page, 'before you start')
      for (const button of await page.locator('main .btn').all()) expect((await button.boundingBox())!.height, 'one line').toBeLessThan(60)
      await page.evaluate(() => {
        const key = 'kabahay.settings.v1'
        localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), agreed: '2026-12-31' }))
      })
      for (const path of ['/', '/shelters/', '/reports/', '/safe/', '/privacy/', '/terms/']) {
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
      await page.evaluate(() => localStorage.setItem('kabahay.people.v1', JSON.stringify([{ name: 'Maria Concepcion Dela Cruz-Villanueva', phone: '+639171234567' }])))
      await page.goto('/safe/')
      await page.locator('#tab-people').click()
      await fits(page, 'people to text')
      for (const tab of await page.getByRole('tab').all()) expect((await tab.boundingBox())!.height, 'one line').toBeLessThan(52)
      await page.locator('#safe-panel li button').click()
      await fits(page, 'removed, with undo')
      await page.locator('#safe-panel button').first().click()
      await page.locator('#tab-send').click()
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
