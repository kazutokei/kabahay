import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { DEFAULTS, withSettings } from './helpers'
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
    await page.getByRole('link', { name: /^Go-bag/ }).click()
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
    await expect(page.getByLabel('Ultra-Lite')).toBeVisible()
    expect(await problems(page), 'settings and go-bag').toEqual([])
    await page.goto('/shelters/')
    await page.getByText('Filters', { exact: true }).click()
    expect(await problems(page), 'filters').toEqual([])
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
    await page.getByRole('button', { name: 'Tell my family' }).click()
    await page.getByText('Add more').click()
    expect(await problems(page), 'check-in with an error').toEqual([])
    await page.getByLabel('Your name').fill('Ana')
    for (const [status, button] of [['Safe at home', 'Tell my family'], ['I need help', 'Make a message for family']]) {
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
    await expect(page.locator('.silong-art')).toHaveCount(1)
    const words = page.locator('[data-tour="now"]')
    const color = await words.evaluate((el) => {
      const { color } = getComputedStyle(el)
      el.style.color = 'transparent'
      return color
    })
    const picture = (await words.screenshot()).toString('base64')
    const worst = await page.evaluate(async ({ picture, color }) => {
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
      const text = light(color.match(/[\d.]+/g)!.map(Number))
      let lowest = 21
      for (let i = 0; i < data.length; i += 4) {
        const behind = light(data, i)
        lowest = Math.min(lowest, (Math.max(text, behind) + 0.05) / (Math.min(text, behind) + 0.05))
      }
      return lowest
    }, { picture, color })
    expect(worst).toBeGreaterThanOrEqual(4.5)
  })
}
