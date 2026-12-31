import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { pickOption, withSettings } from './helpers'

const guide = (page: Page) => page.getByRole('dialog', { name: /./ })
const next = (page: Page) => guide(page).getByRole('button', { name: 'Next' })

async function setUp(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Come in English' }).click()
  await pickOption(page.getByLabel('Your barangay'), 'ermita')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Agree and start' }).click()
}

test('first launch asks for language, barangay and agreement, one at a time, with 911 always there', async ({ page }) => {
  const weather: string[] = []
  await page.route('https://api.open-meteo.com/**', (route) => { weather.push(route.request().url()); return route.abort() })
  await page.goto('/shelters/')
  await expect(page.getByRole('heading', { level: 1, name: 'KaBahay' })).toBeVisible()
  await expect(page.getByRole('navigation')).toHaveCount(0)
  const call = page.locator('header').getByRole('link', { name: 'Call 911' })
  await expect(call).toHaveAttribute('href', 'tel:911')
  const before = (await call.boundingBox())!
  await page.getByRole('button', { name: 'Tuloy ka Taglish' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'fil')
  await expect(page.getByRole('heading', { level: 1, name: 'Saan ang bahay mo?' })).toBeFocused()
  await page.getByRole('button', { name: 'Bumalik' }).click()
  await page.getByRole('button', { name: 'Come in English' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Where is home?' })).toBeFocused()
  await expect(page.getByText('2 of 3')).toBeVisible()
  await expect(page.getByText('Not listed? Choose the nearest one.')).toBeVisible()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByText('Choose your barangay first.')).toBeVisible()
  await pickOption(page.getByLabel('Your barangay'), 'ermita')
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByText('KaBahay is not an emergency service.')).toBeVisible()
  await expect(call).toBeVisible()
  expect(weather).toEqual([])
  await page.getByRole('button', { name: 'Agree and start' }).click()
  await expect(guide(page)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ermita, Manila. Change', includeHidden: true })).toBeVisible()
  await expect.poll(() => weather.length).toBeGreaterThan(0)
  const after = (await page.locator('header a[href="tel:911"]').boundingBox())!
  expect(Math.abs(after.x - before.x)).toBeLessThanOrEqual(1)
  expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(1)
})

test('the opening ends by itself, exactly where the real logo is, and the brand line stays', async ({ page }) => {
  await page.goto('/')
  const mark = page.locator('.opening-mark')
  await expect(mark).toBeVisible()
  // Jump to just before the end and compare the moving logo with the real one.
  await page.evaluate(() => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = 3449 }))
  const [moving, real] = await Promise.all([mark.locator('svg').boundingBox(), page.locator('.hero-words svg').boundingBox()])
  for (const side of ['x', 'y', 'width'] as const) expect(Math.abs(moving![side] - real![side]), side).toBeLessThanOrEqual(1)
  await page.evaluate(() => document.getAnimations().forEach((a) => a.play()))
  await expect(page.locator('.opening')).toHaveCount(0)
  await expect(page.getByText('Malayo man o malapit, magkaBahay.')).toBeVisible()
})

test('911 waits for the house to appear, and one tap skips the opening and brings it at once', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.opening')).toBeVisible()
  const at = (ms: number) => page.evaluate((ms) => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = ms }), ms)
  const call = page.locator('a[href="tel:911"]')
  const onTop = () => call.evaluate((a) => {
    const r = a.getBoundingClientRect()
    return a.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
  })
  await at(1000)
  await expect(call).toBeHidden()
  await at(3200)
  await expect(call).toBeVisible()
  expect(await onTop()).toBe(true)
  await page.reload()
  await expect(page.locator('.opening')).toBeVisible()
  await page.mouse.click(180, 500)
  await expect(page.locator('.opening')).toHaveCount(0, { timeout: 1000 })
  await expect(call).toBeVisible()
  expect(await onTop()).toBe(true)
  await expect(page.getByRole('heading', { level: 1, name: 'KaBahay' })).toBeVisible()
})

test('the opening is only for the first launch, and never for reduced motion or Ultra-Lite', async ({ page, browser }) => {
  await withSettings(page)
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Home', exact: true })).toBeVisible()
  await expect(page.locator('.opening')).toHaveCount(0)
  for (const how of ['reduced motion', 'Ultra-Lite']) {
    const other = await browser.newPage({ baseURL: 'http://localhost:4173', reducedMotion: how === 'reduced motion' ? 'reduce' : 'no-preference' })
    if (how === 'Ultra-Lite') await withSettings(other, { lite: true, agreed: '' })
    await other.goto('/')
    await expect(other.locator('.door')).toHaveCount(3)
    await expect(other.locator('.opening'), how).toHaveCount(0)
    await other.close()
  }
})

test('all three languages are on screen without scrolling, even on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto('/')
  await expect(page.locator('.door')).toHaveCount(3)
  await expect(page.locator('.opening')).toHaveCount(0)
  for (const [width, height] of [[360, 640], [390, 780], [412, 915]]) {
    await page.setViewportSize({ width, height })
    const last = (await page.locator('.door').last().boundingBox())!
    expect(last.y + last.height, `${width} x ${height}`).toBeLessThanOrEqual(height - 8)
  }
})

test('the lights of the house come on as you answer', async ({ page }) => {
  await page.goto('/')
  const scene = page.locator('.welcome svg').last()
  const lit = () => page.locator('.hero-art [fill="#ffcf70" i]').count()
  await expect(scene).toBeVisible()
  await expect(page.locator('.hero-art .glow')).toHaveCount(0)
  const dark = await lit()
  await page.getByRole('button', { name: 'Dayon Bisaya' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Asa ang imong balay?' })).toBeVisible()
  await expect(page.locator('.hero-art .glow')).toHaveCount(1)
  const home = await lit()
  expect(home).toBeGreaterThan(dark)
  await pickOption(page.locator('#setup-place'), 'ermita')
  await expect.poll(lit).toBeGreaterThan(home)
})

test('both policies can be read before agreeing, and Back returns to the same step', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Come in English' }).click()
  await pickOption(page.getByLabel('Your barangay'), 'ermita')
  await page.getByRole('button', { name: 'Next' }).click()
  for (const [link, heading] of [['Privacy Policy', 'Privacy Policy'], ['Terms of Service', 'Terms of Service']]) {
    await page.getByRole('link', { name: link }).click()
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
    await expect(page.locator('header a[href="tel:911"]')).toBeVisible()
    await page.getByRole('link', { name: 'Back' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Before you start' })).toBeVisible()
  }
  await page.getByRole('button', { name: 'Agree and start' }).click()
  await expect(guide(page)).toBeVisible()
})

test('the short version of each policy is in the chosen language, and the full text opens', async ({ page }) => {
  await withSettings(page, { lang: 'bisaya' })
  await page.goto('/privacy/')
  await expect(page.getByRole('heading', { name: 'Unsa ang magpabilin sa balay, ug unsa ang mogawas' })).toBeVisible()
  await expect(page.getByText('Naa sa English ang tibuok teksto.')).toBeVisible()
  const full = page.getByText('The server never receives it')
  await expect(full).toBeHidden()
  await page.getByRole('heading', { name: 'My Circle', exact: true }).click()
  await expect(full).toBeVisible()
  await page.goto('/terms/')
  await expect(page.getByRole('heading', { name: 'Tabang lang, dili rescuer' })).toBeVisible()
})

test('the guide points at real things, and it does not come back', async ({ page }) => {
  await setUp(page)
  const seen: string[] = []
  for (let i = 1; i <= 4; i++) {
    await expect(guide(page)).toContainText(`${i} of 5`)
    await expect(page.locator('[data-tour-ring]')).toBeVisible()
    seen.push((await guide(page).getByRole('heading').textContent())!)
    await next(page).click()
  }
  await expect(guide(page)).toContainText('5 of 5')
  expect(new Set(seen).size).toBe(4)
  await guide(page).getByRole('button', { name: 'Done' }).click()
  await expect(guide(page)).toHaveCount(0)
  await expect(page).toHaveURL('/')
  await page.reload()
  await expect(page.getByRole('link', { name: 'Home', exact: true })).toBeVisible()
  await expect(guide(page)).toHaveCount(0)
})

test('the guide never dials by accident, goes back, and closes with Escape', async ({ page }) => {
  await setUp(page)
  await next(page).click()
  await next(page).click()
  await expect(guide(page)).toContainText('3 of 5')
  const blocked = await page.locator('a[href="tel:911"]').first().evaluate((a) => {
    const r = a.getBoundingClientRect()
    return !a.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
  })
  expect(blocked).toBe(true)
  await guide(page).getByRole('button', { name: 'Back' }).click()
  await expect(guide(page)).toContainText('2 of 5')
  await page.keyboard.press('Escape')
  await expect(guide(page)).toHaveCount(0)
  await page.reload()
  await expect(guide(page)).toHaveCount(0)
})

test('the guide can be replayed from Settings', async ({ page }) => {
  await withSettings(page)
  await page.goto('/reports/')
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Show the guide again' }).click()
  await expect(guide(page)).toContainText('1 of 5')
  await expect(page).toHaveURL('/')
  await guide(page).getByRole('button', { name: 'Skip' }).click()
  await expect(guide(page)).toHaveCount(0)
})

test('the guide card stays on screen at every step, even on a small phone in Taglish', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await withSettings(page, { lang: 'taglish', tourDone: false })
  await page.goto('/')
  for (let i = 1; i <= 5; i++) {
    await expect(guide(page)).toContainText(`${i} sa 5`)
    await page.waitForTimeout(250)
    const box = (await guide(page).boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.y).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(320)
    expect(box.y + box.height).toBeLessThanOrEqual(568)
    if (i < 5) await guide(page).getByRole('button', { name: 'Susunod' }).click()
  }
})

test('deleting my data clears everything and starts over', async ({ page }) => {
  await page.goto('/')
  await setUp(page)
  await page.keyboard.press('Escape')
  await page.getByRole('link', { name: /^Go-bag/ }).click()
  await page.getByLabel('Whistle').check()
  await page.getByRole('link', { name: 'Reports', exact: true }).click()
  await page.getByRole('button', { name: 'Report a problem' }).click()
  await page.getByRole('button', { name: 'Power' }).click()
  await page.getByLabel('Street or landmark').fill('Main St')
  await page.getByLabel('What is happening?').fill('Brownout')
  await page.getByRole('button', { name: 'Save report' }).click()
  await expect(page.getByText('Report saved.')).toBeVisible()
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Delete my data' }).click()
  await page.getByRole('button', { name: 'Yes, delete everything' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'KaBahay' })).toBeVisible()
  const left = await page.evaluate(() => new Promise<number>((resolve) => {
    const open = indexedDB.open('silong')
    open.onsuccess = () => {
      const names = [...open.result.objectStoreNames]
      const tx = open.result.transaction(names)
      let n = Object.keys(localStorage).filter((k) => k.startsWith('silong.')).length
      // The app's own sample reports come back; nothing the person made may.
      for (const name of names) tx.objectStore(name).getAll().onsuccess = (e) => { n += (e.target as IDBRequest<{ origin?: string }[]>).result.filter((r) => r.origin !== 'sample').length }
      tx.oncomplete = () => resolve(n)
    }
  }))
  expect(left).toBe(0)
})

for (const theme of ['light', 'dark']) {
  test(`WCAG AA: setup, guide and policies, ${theme}`, async ({ page }) => {
    const check = async (what: string) => {
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
      expect(violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')}`)), what).toEqual([])
    }
    await withSettings(page, { theme, agreed: '', tourDone: false })
    for (const path of ['/', '/privacy/', '/terms/']) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.locator('.opening')).toHaveCount(0)
      await check(path)
    }
    await page.goto('/')
    await page.getByRole('button', { name: 'Come in English' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Where is home?' })).toBeVisible()
    await page.waitForTimeout(600)
    await check('barangay')
    await pickOption(page.getByLabel('Your barangay'), 'ermita')
    await page.getByRole('button', { name: 'Next' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Before you start' })).toBeVisible()
    await page.waitForTimeout(600)
    await check('before you start')
    await page.getByRole('button', { name: 'Agree and start' }).click()
    await expect(guide(page)).toBeVisible()
    await check('guide')
  })
}

for (const [look, settings] of Object.entries({ live: {}, demo: { mode: 'demo' }, 'Ultra-Lite': { lite: true } })) {
  test(`every step of the guide points at something on screen: ${look}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 })
    await withSettings(page, { lang: 'taglish', tourDone: false, ...settings })
    await page.goto('/')
    for (const [i, target] of ['now', 'conn', 'call', 'tabs', 'settings'].entries()) {
      await expect(guide(page)).toContainText(`${i + 1} sa 5`)
      await page.waitForTimeout(250)
      await expect(page.locator(`[data-tour="${target}"]`)).toHaveCount(1)
      const ring = (await page.locator('[data-tour-ring]').boundingBox())!
      const real = (await page.locator(`[data-tour="${target}"]`).boundingBox())!
      // Around the tabs the ring also takes in the lamp that stands above them.
      if (target === 'tabs') expect(ring.y, target).toBeLessThan(real.y)
      else expect(Math.abs(ring.y - (real.y - 6)), target).toBeLessThanOrEqual(2)
      expect(ring.y + ring.height, target).toBeGreaterThan(0)
      expect(ring.y, target).toBeLessThan(640)
      const card = (await guide(page).boundingBox())!
      const covered = Math.min(card.y + card.height, real.y + real.height) - Math.max(card.y, real.y)
      expect(covered, `${target} is hidden by the guide card`).toBeLessThan(real.height / 2)
      if (i < 4) await guide(page).getByRole('button', { name: 'Susunod' }).click()
    }
  })
}
