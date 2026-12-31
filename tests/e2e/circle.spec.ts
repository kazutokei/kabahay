import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { decryptCirclePayload, formatInviteCode, generateCircleKey, randomToken } from '../../src/lib/circle-crypto'
import { withSettings } from './helpers'

interface Row { memberId: string; ciphertext: string; updatedAt: number; expiresAt: number }

/** Stands in for the relay, so tests never touch the live one. */
async function fakeRelay(page: Page) {
  const relay = { rows: new Map<string, Row>(), puts: [] as { ttlHours: number; ciphertext: string }[], deletes: 0, broken: false }
  await page.context().route('**/v1/circles/**', async (route) => {
    if (relay.broken) return route.abort()
    const request = route.request()
    const memberId = request.url().split('/members/')[1]
    if (request.method() === 'GET') return route.fulfill({ json: { members: [...relay.rows.values()] } })
    if (request.method() === 'DELETE') {
      relay.deletes++
      relay.rows.delete(memberId)
    } else {
      const body = request.postDataJSON()
      relay.puts.push(body)
      relay.rows.set(memberId, { memberId, ciphertext: body.ciphertext, updatedAt: Date.now(), expiresAt: Date.now() + body.ttlHours * 3_600_000 })
    }
    return route.fulfill({ json: { ok: true } })
  })
  return relay
}

async function openCircle(page: Page) {
  await page.context().grantPermissions(['geolocation'])
  await page.context().setGeolocation({ latitude: 14.65, longitude: 121.1 })
  await page.goto('/safe/')
  await page.getByRole('tab', { name: 'Family Circle' }).click()
}
async function startCircle(page: Page) {
  await openCircle(page)
  await page.getByRole('button', { name: 'Start a Family Circle' }).click()
  await page.getByLabel('Your name').fill('Ana')
}
const share = (page: Page) => page.getByRole('button', { name: 'Share my location' })
const stop = (page: Page) => page.getByRole('button', { name: 'Stop sharing' })
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('silong.circle.v1') ?? 'null'))

test('nothing is sent until the person says how they are and taps Share', async ({ page }) => {
  const relay = await fakeRelay(page)
  await withSettings(page)
  await startCircle(page)
  for (const choice of await page.getByRole('radio', { name: /Safe at home|evacuation center|need help/ }).all()) await expect(choice).not.toBeChecked()
  await share(page).click()
  await expect(page.getByText('Choose how you are first.')).toBeVisible()
  expect(relay.puts).toHaveLength(0)
  await page.getByRole('radio', { name: 'Safe at home' }).check()
  expect(relay.puts).toHaveLength(0)
  await share(page).click()
  await expect(page.getByRole('article')).toContainText('Ana')
  await expect(page.getByText(/^Sharing until/)).toBeVisible()
  expect(relay.puts).toHaveLength(1)
  const { secretKey } = await saved(page)
  expect(await decryptCirclePayload(secretKey, relay.puts[0].ciphertext)).toMatchObject({ name: 'Ana', status: 'safe_home', lat: 14.65 })
})

test('an update that fails says so and can be tried again', async ({ page }) => {
  const relay = await fakeRelay(page)
  await withSettings(page)
  await startCircle(page)
  await page.getByRole('radio', { name: 'Safe at home' }).check()
  relay.broken = true
  await share(page).click()
  await expect(page.getByText('Not sent. Your family cannot see this update yet.')).toBeVisible()
  relay.broken = false
  await page.getByRole('button', { name: 'Update now' }).click()
  await expect(page.getByRole('article')).toContainText('Ana')
  await expect(page.getByText('Not sent. Your family cannot see this update yet.')).toHaveCount(0)
})

test('stopping while the phone is still finding the location sends nothing', async ({ page }) => {
  const relay = await fakeRelay(page)
  await withSettings(page)
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (done) => {
      Object.assign(window, { foundMe: () => done({ coords: { latitude: 14, longitude: 121, accuracy: 9 } } as GeolocationPosition) })
    }
  })
  await startCircle(page)
  await page.getByRole('radio', { name: 'Safe at home' }).check()
  await share(page).click()
  await stop(page).click()
  await expect(share(page)).toBeVisible()
  await page.evaluate(() => (window as unknown as { foundMe(): void }).foundMe())
  await page.waitForTimeout(400)
  expect(relay.puts).toHaveLength(0)
})

test('if stopping cannot remove the last location, it says so and tries again', async ({ page }) => {
  const relay = await fakeRelay(page)
  await withSettings(page)
  await startCircle(page)
  await page.getByRole('radio', { name: 'Safe at home' }).check()
  await share(page).click()
  await expect(page.getByRole('article')).toBeVisible()
  relay.broken = true
  await stop(page).click()
  const warning = page.getByText('Your family can still see your last location.')
  await expect(warning).toBeVisible()
  await page.reload()
  await page.getByRole('tab', { name: 'Family Circle' }).click()
  await expect(warning).toBeVisible()
  relay.broken = false
  await page.getByRole('button', { name: 'Remove it now' }).click()
  await expect.poll(() => relay.rows.size).toBe(0)
  await expect(warning).toHaveCount(0)
})

test('sharing keeps going on time, and never outlives the chosen end', async ({ page }) => {
  const relay = await fakeRelay(page)
  await page.clock.install({ time: Date.UTC(2026, 11, 31, 4) })
  await withSettings(page)
  await startCircle(page)
  await page.getByRole('radio', { name: 'Safe at home' }).check()
  await share(page).click()
  await expect(page.getByRole('article')).toBeVisible()
  // Hidden when the update was due: it must catch up instead of stopping for good.
  await page.evaluate(() => Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }))
  await page.clock.runFor(16 * 60_000)
  expect(relay.puts).toHaveLength(1)
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect.poll(() => relay.puts.length).toBe(2)
  expect(relay.puts[1].ttlHours).toBeLessThan(24)
  await page.clock.fastForward(24 * 3_600_000)
  await expect(share(page)).toBeVisible()
  await expect.poll(() => relay.rows.size).toBe(0)
})

test('someone who needs help is told to call 911 first', async ({ page }) => {
  await fakeRelay(page)
  await withSettings(page)
  await startCircle(page)
  await page.getByRole('radio', { name: 'I need help' }).check()
  await expect(page.locator('main').getByRole('link', { name: 'Call 911' })).toBeVisible()
  await expect(page.getByText(/does not alert rescuers/)).toBeVisible()
})

test('leaving asks first, because the invite is needed to come back', async ({ page }) => {
  await fakeRelay(page)
  await withSettings(page)
  await startCircle(page)
  await page.getByRole('button', { name: 'Leave circle' }).click()
  await expect(page.getByText('You will need the invite to come back.')).toBeVisible()
  await page.getByRole('button', { name: 'Cancel' }).click()
  expect(await saved(page)).not.toBeNull()
  await page.getByRole('button', { name: 'Leave circle' }).click()
  await page.getByRole('button', { name: 'Yes, leave' }).click()
  await expect(page.getByRole('button', { name: 'Start a Family Circle' })).toBeVisible()
  expect(await saved(page)).toBeNull()
})

test('an invite link joins, hides its key, and never replaces a circle without asking', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('pageerror', (e) => errors.push(e.message))
  const relay = await fakeRelay(page)
  await withSettings(page)
  const [first, second] = [0, 1].map(() => ({ id: randomToken(18), key: generateCircleKey() }))
  await page.goto(`/safe/#circle=${first.id}&key=${first.key}`)
  await expect(page.getByLabel('Your name')).toBeVisible()
  await expect(page).toHaveURL('/safe/')
  expect((await saved(page)).circleId).toBe(first.id)
  expect(relay.puts).toHaveLength(0)
  await page.goto('/')
  await page.goto(`/safe/#circle=${second.id}&key=${second.key}`)
  await expect(page.getByText('You opened an invite to another circle.')).toBeVisible()
  expect((await saved(page)).circleId).toBe(first.id)
  await page.getByRole('button', { name: 'Leave this one and join' }).click()
  await expect.poll(async () => (await saved(page)).circleId).toBe(second.id)
  // Only the page's own mistakes: other services may be unreachable during a test.
  expect(errors.filter((e) => !/CORS|Failed to load/.test(e))).toEqual([])
})

test('Delete my data also removes the shared location', async ({ page }) => {
  const relay = await fakeRelay(page)
  await withSettings(page)
  await startCircle(page)
  await page.getByRole('radio', { name: 'Safe at home' }).check()
  await share(page).click()
  await expect(page.getByRole('article')).toBeVisible()
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Delete my data' }).click()
  await page.getByRole('button', { name: 'Yes, delete everything' }).click()
  await expect(page).toHaveURL('/')
  expect(await saved(page)).toBeNull()
  expect(relay.rows.size).toBe(0)
})

test('without signal, Delete my data warns first and can still clear the phone', async ({ page }) => {
  const relay = await fakeRelay(page)
  await withSettings(page)
  await startCircle(page)
  await page.getByRole('radio', { name: 'Safe at home' }).check()
  await share(page).click()
  await expect(page.getByRole('article')).toBeVisible()
  relay.broken = true
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Delete my data' }).click()
  await page.getByRole('button', { name: 'Yes, delete everything' }).click()
  await expect(page.getByText(/Nothing was deleted yet/)).toBeVisible()
  expect(await saved(page)).not.toBeNull()
  await page.getByRole('button', { name: 'Delete from this phone only' }).click()
  await expect(page).toHaveURL('/')
  expect(await saved(page)).toBeNull()
})

test('the policy says what Family Circle sends', async ({ page }) => {
  await withSettings(page)
  await page.goto('/privacy/')
  await expect(page.getByRole('heading', { name: 'Family Circle' })).toBeVisible()
  await expect(page.locator('main')).not.toContainText('KaBahay does not send it anywhere')
})

test('the two views can be switched with the arrow keys', async ({ page }) => {
  await withSettings(page)
  await page.goto('/safe/')
  await page.getByRole('tab', { name: 'Send update' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('tab', { name: 'Family Circle' })).toBeFocused()
  await expect(page.getByRole('tabpanel', { name: 'Family Circle' })).toBeVisible()
})

for (const theme of ['light', 'dark']) {
  test(`WCAG AA and 44px targets: Family Circle, ${theme}`, async ({ page }) => {
    await fakeRelay(page)
    await withSettings(page, { theme })
    await page.setViewportSize({ width: 360, height: 740 })
    const check = async (what: string) => {
      await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))))
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
      expect(violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')}`)), what).toEqual([])
      const small = await page.locator('main :is(button, a, input:not([type=radio]))').evaluateAll((all) =>
        all.filter((el) => el.getBoundingClientRect().height > 0 && el.getBoundingClientRect().height < 43.5).map((el) => el.textContent))
      expect(small, what).toEqual([])
    }
    await openCircle(page)
    await check('start')
    await page.getByRole('button', { name: 'Start a Family Circle' }).click()
    await page.getByRole('button', { name: 'Sharing options' }).click()
    await share(page).click()
    await check('before sharing, with an error')
    await page.getByLabel('Your name').fill('Ana')
    await page.getByRole('radio', { name: 'I need help' }).check()
    await share(page).click()
    await expect(page.getByRole('article')).toBeVisible()
    await check('sharing')
  })
}

test('an invite code can be typed in', async ({ page }) => {
  await fakeRelay(page)
  await withSettings(page)
  await openCircle(page)
  await page.getByLabel('Invite link or code').fill('nope')
  await page.getByRole('button', { name: 'Join circle' }).click()
  await expect(page.getByText('Paste the whole invite link or code.')).toBeVisible()
  await page.getByLabel('Invite link or code').fill(formatInviteCode(randomToken(18), generateCircleKey()))
  await page.getByRole('button', { name: 'Join circle' }).click()
  await expect(page.getByLabel('Your name')).toBeVisible()
})
