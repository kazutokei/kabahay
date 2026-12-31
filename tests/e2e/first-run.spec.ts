import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { pickOption, withSettings } from './helpers'

const guide = (page: Page) => page.getByRole('dialog', { name: /./ })
const next = (page: Page) => guide(page).getByRole('button', { name: 'Next' })

async function setUp(page: Page) {
  await page.goto('/')
  await pickOption(page.getByLabel('Your barangay'), 'ermita')
  await page.getByRole('button', { name: 'Agree and start' }).click()
}

test('first launch asks for language, barangay and agreement, with 911 always there', async ({ page }) => {
  const weather: string[] = []
  await page.route('https://api.open-meteo.com/**', (route) => { weather.push(route.request().url()); return route.abort() })
  await page.goto('/shelters/')
  await expect(page.getByRole('heading', { name: 'Welcome to KaBahay' })).toBeVisible()
  await expect(page.getByRole('navigation')).toHaveCount(0)
  const call = page.locator('header').getByRole('link', { name: 'Call 911' })
  await expect(call).toHaveAttribute('href', 'tel:911')
  const before = (await call.boundingBox())!
  await expect(page.getByText('You can change this later in Settings.')).toBeVisible()
  await expect(page.getByText('KaBahay is not an emergency service.')).toBeVisible()
  await page.getByRole('button', { name: 'Agree and start' }).click()
  await expect(page.getByText('Choose your barangay first.')).toBeVisible()
  expect(weather).toEqual([])
  await page.getByRole('radio', { name: 'Taglish' }).check()
  await expect(page.locator('html')).toHaveAttribute('lang', 'fil')
  await page.getByRole('radio', { name: 'English' }).check()
  await pickOption(page.getByLabel('Your barangay'), 'ermita')
  await page.getByRole('button', { name: 'Agree and start' }).click()
  await expect(guide(page)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ermita, Manila. Change', includeHidden: true })).toBeVisible()
  await expect.poll(() => weather.length).toBeGreaterThan(0)
  const after = (await page.locator('header a[href="tel:911"]').boundingBox())!
  expect(Math.abs(after.x - before.x)).toBeLessThanOrEqual(1)
  expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(1)
})

test('both policies can be read before agreeing', async ({ page }) => {
  await page.goto('/')
  for (const [link, heading] of [['Privacy Policy', 'Privacy Policy'], ['Terms of Service', 'Terms of Service']]) {
    await page.getByRole('link', { name: link }).click()
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
    await expect(page.locator('header a[href="tel:911"]')).toBeVisible()
    await page.getByRole('link', { name: 'Back' }).click()
    await expect(page.getByRole('heading', { name: 'Welcome to KaBahay' })).toBeVisible()
  }
})

test('the guide points at real things, tabs can be tapped, and it does not come back', async ({ page }) => {
  await setUp(page)
  const seen: string[] = []
  for (let i = 1; i <= 3; i++) {
    await expect(guide(page)).toContainText(`${i} of 7`)
    await expect(page.locator('[data-tour-ring]')).toBeVisible()
    seen.push((await guide(page).getByRole('heading').textContent())!)
    await next(page).click()
  }
  for (const [name, path] of [['Shelters', '/shelters/'], ['Reports', '/reports/'], ["I'm Safe", '/safe/']]) {
    await page.getByRole('link', { name, exact: true }).click()
    await expect(page).toHaveURL(path)
  }
  await expect(guide(page)).toContainText('7 of 7')
  expect(new Set(seen).size).toBe(3)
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
  await expect(guide(page)).toContainText('3 of 7')
  const blocked = await page.locator('a[href="tel:911"]').first().evaluate((a) => {
    const r = a.getBoundingClientRect()
    return !a.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
  })
  expect(blocked).toBe(true)
  await guide(page).getByRole('button', { name: 'Back' }).click()
  await expect(guide(page)).toContainText('2 of 7')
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
  await expect(guide(page)).toContainText('1 of 7')
  await expect(page).toHaveURL('/')
  await guide(page).getByRole('button', { name: 'Skip' }).click()
  await expect(guide(page)).toHaveCount(0)
})

test('the guide card stays on screen at every step, even on a small phone in Taglish', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await withSettings(page, { lang: 'taglish', tourDone: false })
  await page.goto('/')
  for (let i = 1; i <= 7; i++) {
    await expect(guide(page)).toContainText(`${i} sa 7`)
    await page.waitForTimeout(250)
    const box = (await guide(page).boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.y).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(320)
    expect(box.y + box.height).toBeLessThanOrEqual(568)
    if (i < 7) await guide(page).getByRole('button', { name: 'Susunod' }).click()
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
  await expect(page.getByRole('heading', { name: 'Welcome to KaBahay' })).toBeVisible()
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
      await check(path)
    }
    await setUp(page)
    await expect(guide(page)).toBeVisible()
    await check('guide')
  })
}

for (const [look, settings] of Object.entries({ live: {}, demo: { mode: 'demo' }, 'Ultra-Lite': { lite: true } })) {
  test(`every step of the guide points at something on screen: ${look}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 })
    await withSettings(page, { lang: 'taglish', tourDone: false, ...settings })
    await page.goto('/')
    for (const [i, target] of ['now', 'conn', 'call', '/shelters/', '/reports/', '/safe/', 'settings'].entries()) {
      await expect(guide(page)).toContainText(`${i + 1} sa 7`)
      await page.waitForTimeout(250)
      await expect(page.locator(`[data-tour="${target}"]`)).toHaveCount(1)
      const ring = (await page.locator('[data-tour-ring]').boundingBox())!
      const real = (await page.locator(`[data-tour="${target}"]`).boundingBox())!
      expect(Math.abs(ring.y - (real.y - 6)), target).toBeLessThanOrEqual(2)
      expect(ring.y + ring.height, target).toBeGreaterThan(0)
      expect(ring.y, target).toBeLessThan(640)
      const card = (await guide(page).boundingBox())!
      const covered = Math.min(card.y + card.height, real.y + real.height) - Math.max(card.y, real.y)
      expect(covered, `${target} is hidden by the guide card`).toBeLessThan(real.height / 2)
      if (i < 6) await guide(page).getByRole('button', { name: 'Susunod' }).click()
    }
  })
}
