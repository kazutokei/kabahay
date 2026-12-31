import { expect, test, type Page } from '@playwright/test'
import { mockLiveReports, pickOption, pickTown, savedForOffline, statusLine, withSettings } from './helpers'

const cards = (page: Page) => page.getByRole('article')
const mine = (page: Page) => cards(page).filter({ hasText: 'Yours' })

async function writeReport(page: Page, summary = 'Knee-deep water on our street') {
  await page.getByRole('button', { name: 'Report a problem' }).click()
  const form = page.getByRole('form')
  await form.getByRole('button', { name: 'Flood' }).click()
  await form.getByRole('radio', { name: /^Knee-deep/ }).check()
  await form.getByRole('button', { name: 'Next' }).click()
  await pickTown(form.getByRole('combobox', { name: 'City or town' }), 'Cebu City, Cebu')
  await form.getByLabel('Street or landmark').fill('Gorordo Ave')
  await form.getByLabel('Note (optional)').fill(summary)
  await form.getByRole('button', { name: 'Save report' }).click()
}

test('a report written offline waits, survives a reload, and is delivered exactly once', async ({ page, context }) => {
  await withSettings(page)
  await savedForOffline(page)
  await page.goto('/reports/')
  await context.setOffline(true)
  await expect(statusLine(page)).toContainText('Offline')
  await writeReport(page)
  await expect(mine(page)).toContainText('Queued: will send when online')
  await expect(page.getByText('1 queued')).toBeVisible()
  await page.reload()
  await expect(mine(page)).toContainText('Queued: will send when online')
  await context.setOffline(false)
  await expect(mine(page)).toContainText('Synced (demo)')
  await expect(mine(page)).toHaveCount(1)
  await expect(page.getByText(/\d queued/)).toHaveCount(0)
  const delivered = await page.evaluate(() => new Promise<number>((resolve) => {
    const open = indexedDB.open('kabahay')
    open.onsuccess = () => {
      const count = open.result.transaction('server').objectStore('server').count()
      count.onsuccess = () => resolve(count.result)
    }
  }))
  expect(delivered).toBe(1)
})

test('says plainly that reports stay here, and where to send a real one', async ({ page }) => {
  await withSettings(page)
  await page.goto('/reports/')
  await expect(page.getByText('Demo sync. Reports stay on this device.')).toBeVisible()
  await expect(page.getByRole('link', { name: /MapaKalamidad/ })).toHaveAttribute('href', 'https://mapakalamidad.ph/')
})

test('nothing is made up outside the simulator, and an empty page does not promise dry streets', async ({ page }) => {
  await withSettings(page)
  await page.goto('/reports/')
  await expect(page.getByText('No reports yet.')).toBeVisible()
  await expect(page.getByText('This does not mean the streets are dry.')).toBeVisible()
  await expect(cards(page)).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Clear filters' })).toHaveCount(0)
  await expect(page.locator('main')).not.toContainText('Sample')
})

test('reports from MapaKalamidad show, and a flood without a depth is never given one', async ({ page }) => {
  await withSettings(page)
  await mockLiveReports(page, [{ lat: 14.661, lng: 121.101, title: 'Tumana Bridge' }])
  await page.goto('/reports/')
  await expect(page.getByRole('heading', { name: 'Flood in Marikina City.' })).toBeVisible()
  const hero = page.locator('main > section').first()
  await expect(hero).toContainText('Depth not given')
  await expect(hero.locator('.kabahay-art')).toHaveCount(0)
  await expect(cards(page)).toHaveCount(1)
  await expect(cards(page)).toContainText('MapaKalamidad')
  await expect(page.locator('main')).not.toContainText('-deep')
})

test('mistakes are explained beside each field', async ({ page }) => {
  await withSettings(page)
  await page.goto('/reports/')
  await page.getByRole('button', { name: 'Report a problem' }).click()
  const form = page.getByRole('form')
  await form.getByRole('button', { name: 'Flood' }).click()
  await form.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByText('Choose a flood depth.')).toBeVisible()
  await expect(form.getByRole('radio').first()).toBeFocused()
  await form.getByRole('radio', { name: /^Tire-deep/ }).check()
  await expect(form).toContainText('No vehicles can pass')
  await form.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByText('Do not include names, phone numbers')).toBeVisible()
  await expect(page.getByText('Demo sync. Reports stay on this device.')).toBeVisible()
  await form.getByRole('button', { name: 'Save report' }).click()
  await expect(page.getByText('Fill this in.')).toHaveCount(1)
  await expect(page.getByLabel('Street or landmark')).toBeFocused()
  await expect(mine(page)).toHaveCount(0)
})

test('filters combine', async ({ page }) => {
  await withSettings(page, { mode: 'demo' })
  await page.goto('/reports/')
  await pickOption(page.getByRole('combobox', { name: 'City or town' }), 'Cebu City, Cebu')
  await expect(cards(page)).toHaveCount(2)
  await page.getByRole('radio', { name: 'Road' }).check()
  await expect(cards(page)).toHaveCount(1)
  await page.getByRole('radio', { name: 'Water', exact: true }).check()
  await expect(page.getByText('No reports match these filters.')).toBeVisible()
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(cards(page).first()).toBeVisible()
})

test('old reports sit behind "Older", and votes can be changed', async ({ page }) => {
  await withSettings(page, { mode: 'demo' })
  await page.goto('/reports/')
  const older = page.getByText('Older reports (1)')
  const inOlder = page.locator('details article')
  await expect(inOlder).toBeHidden()
  await older.click()
  await expect(inOlder.getByText('Likely subsided')).toBeVisible()
  const card = cards(page).filter({ hasText: 'Riverside streets' })
  const still = card.getByRole('button', { name: /Still happening/ })
  const gone = card.getByRole('button', { name: /Subsided/ })
  await expect(still).toContainText('3')
  await still.click()
  await expect(still).toContainText('4')
  await expect(still).toHaveAttribute('aria-pressed', 'true')
  await gone.click()
  await expect(still).toContainText('3')
  await expect(gone).toContainText('1')
})

test('if saving fails, the text stays and the app says so', async ({ page }) => {
  await withSettings(page)
  await page.goto('/reports/')
  await expect(page.getByText('No reports yet.')).toBeVisible()
  await page.evaluate(() => {
    IDBObjectStore.prototype.add = () => { throw new DOMException('full', 'QuotaExceededError') }
  })
  await writeReport(page, 'Do not lose this')
  await expect(page.getByText('Your report was not saved.')).toBeVisible()
  await expect(page.getByLabel('Note (optional)')).toHaveValue('Do not lose this')
  await expect(mine(page)).toHaveCount(0)
})

test('chest-deep floods show 911', async ({ page }) => {
  await withSettings(page, { mode: 'demo' })
  await page.goto('/reports/')
  const card = cards(page).filter({ hasText: 'Chest-deep or more' })
  await expect(card.getByRole('link', { name: 'Call 911' })).toHaveAttribute('href', 'tel:911')
})

test('a saved report is confirmed and shown, even if a filter would hide it', async ({ page }) => {
  await withSettings(page)
  await page.goto('/reports/')
  await page.getByRole('radio', { name: 'Power' }).check()
  await writeReport(page)
  await expect(page.getByText('Report saved.')).toBeFocused()
  await expect(mine(page)).toHaveCount(1)
  const still = mine(page).getByRole('button', { name: /Still happening/ })
  await still.click()
  await expect(still).toContainText('1')
  await expect(still).toBeFocused()
})

test('two open tabs deliver one report once', async ({ page, context }) => {
  await withSettings(page)
  await savedForOffline(page)
  await page.goto('/reports/')
  const other = await context.newPage()
  await other.goto('/reports/')
  await context.setOffline(true)
  await expect(statusLine(page)).toContainText('Offline')
  await writeReport(page)
  await expect(mine(page)).toContainText('Queued: will send when online')
  await other.reload()
  await expect(mine(other)).toContainText('Queued: will send when online')
  await context.setOffline(false)
  for (const tab of [page, other]) {
    await tab.reload()
    await expect(mine(tab)).toContainText('Synced (demo)')
    await expect(mine(tab)).toHaveCount(1)
  }
})

test('category tabs filter the list', async ({ page }) => {
  await withSettings(page, { mode: 'demo' })
  await page.goto('/reports/')
  await expect(page.getByRole('radio', { name: 'All' })).toBeChecked()
  await page.getByRole('radio', { name: 'Power' }).check()
  await expect(cards(page)).toHaveCount(2)
  for (const row of await cards(page).all()) await expect(row.getByRole('heading')).toHaveText('Power')
})

test('Report a problem is always in reach and covers nothing', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await withSettings(page, { mode: 'demo' })
  await page.goto('/reports/')
  await expect(cards(page).first()).toBeVisible()
  const button = page.getByRole('button', { name: 'Report a problem' })
  await expect(button).toBeInViewport({ ratio: 1 })
  await page.getByText('Older reports (1)').click()
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await expect(button).toBeInViewport({ ratio: 1 })
  const last = (await cards(page).last().getByRole('button', { name: /Subsided/ }).boundingBox())!
  const report = (await button.boundingBox())!
  const tabs = (await page.getByRole('navigation').boundingBox())!
  expect(last.y + last.height).toBeLessThanOrEqual(report.y)
  expect(report.y + report.height).toBeLessThanOrEqual(tabs.y)
  const lamp = (await page.locator('[data-lamp]').boundingBox())!
  expect(report.y + report.height).toBeLessThanOrEqual(lamp.y)
})

test('a row says whose it is and how high the water is', async ({ page }) => {
  await withSettings(page, { mode: 'demo' })
  await page.goto('/reports/')
  const row = cards(page).filter({ hasText: 'Creekside homes' })
  await expect(row).toContainText('Sample')
  await expect(row).toContainText('Tire-deep')
  await expect(row).toContainText('No vehicles can pass')
  await expect(row.locator('[data-part="water"]')).toHaveCount(1)
})

async function startFlood(page: Page) {
  await withSettings(page)
  await page.goto('/reports/')
  await page.getByRole('button', { name: 'Report a problem' }).click()
  await page.getByRole('button', { name: 'Flood' }).click()
}
const stepTitle = (page: Page) => page.getByRole('form').getByRole('heading')

test('all seven depths can be chosen, each with its height and what can pass', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await startFlood(page)
  const depths = [
    ['Chest-deep or more', 45, 'No vehicles can pass'], ['Waist-deep', 37, 'No vehicles can pass'], ['Tire-deep', 26, 'No vehicles can pass'],
    ['Knee-deep', 19, 'Not passable to light vehicles'], ['Half-tire deep', 13, 'Not passable to light vehicles'],
    ['Half-knee deep', 10, 'Passable to all vehicles'], ['Gutter-deep', 8, 'Passable to all vehicles'],
  ] as const
  await expect(page.getByRole('radio')).toHaveCount(7)
  for (const [name, inches, access] of depths) {
    const choice = page.getByRole('radio', { name, exact: true })
    expect((await choice.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    await choice.check()
    const says = page.getByRole('form').getByRole('status')
    await expect(says).toContainText(name)
    await expect(says).toContainText(`about ${inches} in`)
    await expect(says).toContainText(access)
    await expect(page.getByRole('form').getByRole('link', { name: 'Call 911' })).toHaveCount(inches >= 37 ? 1 : 0)
    if (inches >= 37) await expect(page.getByRole('form').getByRole('link', { name: 'Call 911' })).toBeInViewport({ ratio: 1 })
  }
})

test('Back goes one step at a time and keeps what was typed', async ({ page }) => {
  await startFlood(page)
  await expect(stepTitle(page)).toHaveText('How deep is the flood?')
  await expect(stepTitle(page)).toBeFocused()
  await page.getByRole('radio', { name: 'Waist-deep' }).check()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(stepTitle(page)).toHaveText('Where is it?')
  await expect(stepTitle(page)).toBeFocused()
  await page.getByLabel('Street or landmark').fill('Near the chapel')
  await page.goBack()
  await expect(stepTitle(page)).toHaveText('How deep is the flood?')
  await expect(page.getByRole('radio', { name: 'Waist-deep' })).toBeChecked()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByLabel('Street or landmark')).toHaveValue('Near the chapel')
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(stepTitle(page)).toHaveText('What is the problem?')
  await page.goBack()
  await expect(page.getByText('No reports yet.')).toBeVisible()
  await expect(page).toHaveURL('/reports/')
  // Even leaving by accident loses nothing.
  await page.getByRole('button', { name: 'Report a problem' }).click()
  await page.getByRole('button', { name: 'Flood' }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByLabel('Street or landmark')).toHaveValue('Near the chapel')
})

test('other problems skip the depth and need a few words', async ({ page }) => {
  await withSettings(page)
  await page.goto('/reports/')
  await page.getByRole('button', { name: 'Report a problem' }).click()
  await page.getByRole('button', { name: 'Power' }).click()
  await expect(stepTitle(page)).toHaveText('Where is it?')
  await page.getByLabel('Street or landmark').fill('Main St')
  await page.getByRole('button', { name: 'Save report' }).click()
  await expect(page.getByText('Fill this in.')).toHaveCount(1)
  await page.getByLabel('What is happening?').fill('Brownout')
  await page.getByRole('button', { name: 'Save report' }).click()
  await expect(mine(page)).toContainText('Brownout')
  await page.goBack()
  await expect(page.getByRole('form')).toHaveCount(0)
})

test('the street shows the deepest flood in the chosen town', async ({ page }) => {
  await withSettings(page, { mode: 'demo' })
  await page.goto('/reports/')
  await expect(page.getByRole('heading', { name: 'Chest-deep or more in Marikina City.' })).toBeVisible()
  await expect(page.locator('main > section').first()).toContainText('Sample')
  await expect(page.locator('main')).not.toContainText(/about \d+ in/)
  await expect(page.locator('main > section').first().locator('[data-part="water"]')).toHaveCount(1)
})

test('with no flood reported, the street is dry and the words do not promise it is', async ({ page }) => {
  await withSettings(page, { barangayId: 'santolan' })
  await page.goto('/reports/')
  await expect(page.getByText('This does not mean the streets are dry.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'No floods reported in Pasig City.' })).toBeVisible()
  await expect(page.locator('main > section').first().locator('[data-part="water"]')).toHaveCount(0)
})

test('when the phone blocks saved data, the page never claims there are no floods', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => { throw new DOMException('blocked', 'SecurityError') }
  })
  await withSettings(page)
  await page.goto('/reports/')
  await expect(page.locator('main [role="alert"]').first()).toBeVisible()
  await expect(page.getByText(/No floods reported/)).toHaveCount(0)
})
