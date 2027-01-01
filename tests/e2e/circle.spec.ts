import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { decryptCirclePayload, encryptCirclePayload, formatInviteCode, generateCircleKey, randomToken } from '../../src/lib/circle-crypto'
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
  await page.getByRole('tab', { name: 'My Circle' }).click()
}
async function startCircle(page: Page) {
  await openCircle(page)
  await page.getByRole('button', { name: 'Start a circle' }).click()
  await page.getByLabel('Your name').fill('Ana')
}
const share = (page: Page) => page.getByRole('button', { name: 'Share my location' })
const stop = (page: Page) => page.getByRole('button', { name: 'Stop sharing' })
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('kabahay.circle.v1') ?? 'null'))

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
  await expect(page.getByText('Not sent. Your circle cannot see this update yet.')).toBeVisible()
  relay.broken = false
  await page.getByRole('button', { name: 'Update now' }).click()
  await expect(page.getByRole('article')).toContainText('Ana')
  await expect(page.getByText('Not sent. Your circle cannot see this update yet.')).toHaveCount(0)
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
  const warning = page.getByText('Your circle can still see your last location.')
  await expect(warning).toBeVisible()
  await page.reload()
  await page.getByRole('tab', { name: 'My Circle' }).click()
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
  await expect(page.getByRole('button', { name: 'Start a circle' })).toBeVisible()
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
  let answer = () => {}
  const held = new Promise<void>((resolve) => { answer = resolve })
  await page.context().route('**/v1/circles/**', async (route) => { await held; await route.fallback() })
  await page.getByRole('button', { name: 'Yes, delete everything' }).click()
  await expect(page.getByRole('button', { name: 'Deleting…' })).toBeDisabled()
  answer()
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

test('the policy says what My Circle sends', async ({ page }) => {
  await withSettings(page)
  await page.goto('/privacy/')
  await expect(page.getByRole('heading', { name: 'My Circle' })).toBeVisible()
  await expect(page.locator('main')).not.toContainText('KaBahay does not send it anywhere')
})

test('My Circle can be reached with the arrow keys', async ({ page }) => {
  await withSettings(page)
  await page.goto('/safe/')
  await page.getByRole('tab', { name: 'Send update' }).focus()
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByRole('tab', { name: 'My Circle' })).toBeFocused()
  await expect(page.getByRole('tabpanel', { name: 'My Circle' })).toBeVisible()
})

for (const theme of ['light', 'dark']) {
  test(`WCAG AA and 44px targets: My Circle, ${theme}`, async ({ page }) => {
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
    await page.getByRole('button', { name: 'Start a circle' }).click()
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

const NOON = Date.UTC(2026, 11, 31, 4)
const HOUR = 3_600_000
/** Puts another person's update on the relay, then gets it. */
async function addMember(page: Page, relay: Awaited<ReturnType<typeof fakeRelay>>, update: object) {
  const { secretKey } = await saved(page)
  const memberId = randomToken(16)
  const ciphertext = await encryptCirclePayload(secretKey, { name: 'Ben', status: 'safe_home', place: 'Brgy. Tumana, Marikina City', ...update })
  relay.rows.set(memberId, { memberId, ciphertext, updatedAt: NOON, expiresAt: NOON + 72 * HOUR })
  await page.getByRole('button', { name: 'Refresh' }).click()
  return page.getByRole('article').filter({ hasText: 'Ben' })
}

test('an update from another version of KaBahay never breaks the screen, now or after reopening', async ({ page }) => {
  const relay = await fakeRelay(page)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await withSettings(page)
  await openCircle(page)
  await page.getByRole('button', { name: 'Start a circle' }).click()
  const { secretKey } = await saved(page)
  const memberId = randomToken(16)
  relay.rows.set(memberId, { memberId, ciphertext: await encryptCirclePayload(secretKey, { name: 'Ben', status: 'hurt', at: Date.now() }), updatedAt: Date.now(), expiresAt: Date.now() + 3_600_000 })
  await page.getByRole('button', { name: 'Refresh' }).click()
  const check = async () => {
    await expect(page.getByRole('article')).toContainText('Status not readable')
    await expect(page.getByRole('heading', { name: 'No recent word: Ben' })).toBeVisible()
  }
  await check()
  // A phone that already saved the bad update, before KaBahay learned to clean it.
  await page.evaluate(() => {
    const circle = JSON.parse(localStorage.getItem('kabahay.circle.v1')!)
    circle.cachedMembers = [{ ...circle.cachedMembers[0], status: 'hurt' }, { name: 5 }, null]
    localStorage.setItem('kabahay.circle.v1', JSON.stringify(circle))
  })
  relay.broken = true
  await page.reload()
  await page.getByRole('tab', { name: 'My Circle' }).click()
  await check()
  expect(errors).toEqual([])
})

test('an open circle gets new updates by itself', async ({ page }) => {
  const relay = await fakeRelay(page)
  await withSettings(page)
  await page.clock.install()
  await openCircle(page)
  await page.getByRole('button', { name: 'Start a circle' }).click()
  const { secretKey } = await saved(page)
  const memberId = randomToken(16)
  relay.rows.set(memberId, { memberId, ciphertext: await encryptCirclePayload(secretKey, { name: 'Ben', status: 'safe_home', place: 'Tumana', at: Date.now() }), updatedAt: Date.now(), expiresAt: Date.now() + 3_600_000 })
  // A longer jump would also use up the 15 seconds a request may take.
  await page.clock.runFor(5 * 60_000 + 1000)
  await expect(page.getByRole('article')).toContainText('Ben')
})

test('an old "safe" never looks new just because the location is new', async ({ page }) => {
  const relay = await fakeRelay(page)
  await page.clock.install({ time: NOON })
  await withSettings(page)
  await startCircle(page)
  const ben = await addMember(page, relay, { at: NOON - 2 * 60_000, statusAt: NOON - 5 * HOUR, lat: 10.3, lng: 123.9 })
  await expect(ben).toContainText('Said this 5 h ago')
  await expect(ben).toContainText('Location sent 2 min ago')
})

test('the area from Settings is never shown as where someone is', async ({ page }) => {
  const relay = await fakeRelay(page)
  await page.clock.install({ time: NOON })
  await withSettings(page)
  await startCircle(page)
  await expect(page.getByText(/No new update does not always mean danger/)).toHaveCount(0)
  const ben = await addMember(page, relay, { at: NOON - 3 * HOUR, statusAt: NOON - 3 * HOUR })
  await expect(ben).toContainText('Area set in the app: Brgy. Tumana, Marikina City')
  await expect(ben).toContainText('No exact location was shared.')
  await expect(ben).toContainText('Last update 3 h ago. Their app may be closed or have no signal.')
  // Whoever is watching is told what silence means, and whose weather Home shows.
  await expect(page.getByText(/No new update does not always mean danger/)).toBeVisible()
  await expect(page.getByText(/The weather on Home is only for Brgy. Tumana/)).toBeVisible()
})

test('automatic updates keep the time the status was said, and the app asks again after a while', async ({ page }) => {
  const relay = await fakeRelay(page)
  await page.clock.install({ time: NOON })
  await withSettings(page)
  await startCircle(page)
  await page.getByRole('radio', { name: 'Safe at home' }).check()
  await share(page).click()
  await expect(page.getByRole('article')).toBeVisible()
  const { secretKey } = await saved(page)
  const last = async () => (await decryptCirclePayload<{ at: number; statusAt: number }>(secretKey, relay.puts.at(-1)!.ciphertext))!
  const first = await last()
  // One jump. Running every timer on the way would also use up the time allowed for sending.
  await page.clock.fastForward(16 * 60_000)
  await expect.poll(() => relay.puts.length).toBe(2)
  expect((await last()).statusAt).toBe(first.statusAt)
  expect((await last()).at).toBeGreaterThan(first.at)
  const ask = page.getByText(/You said "Safe at home" 4 h ago. Is that still right\?/)
  await expect(ask).toHaveCount(0)
  await page.clock.fastForward(4 * HOUR)
  await expect(ask).toBeVisible()
  await expect.poll(() => relay.puts.length).toBe(3)
  expect((await last()).statusAt).toBe(first.statusAt)
  await expect(page.getByRole('button', { name: 'Update now' })).toBeEnabled()
  await page.getByRole('button', { name: 'Yes, still right' }).click()
  await expect(ask).toHaveCount(0)
  await expect.poll(() => relay.puts.length).toBe(4)
  expect((await last()).statusAt).toBeGreaterThan(first.statusAt + 4 * HOUR)
})

test('a changed status says it is not sent until it is', async ({ page }) => {
  const relay = await fakeRelay(page)
  await withSettings(page)
  await startCircle(page)
  await page.getByRole('radio', { name: 'Safe somewhere else' }).check()
  await share(page).click()
  await expect(page.getByRole('article')).toContainText('Safe somewhere else')
  await page.getByRole('radio', { name: 'I need help' }).check()
  const notYet = page.getByText('Not sent yet. Tap Update now to send it.')
  await expect(notYet).toBeVisible()
  await page.getByRole('button', { name: 'Update now' }).click()
  await expect(page.getByRole('article')).toContainText('I need help')
  await expect(notYet).toHaveCount(0)
  expect(relay.puts).toHaveLength(2)
})

for (const lang of ['en', 'taglish', 'bisaya'] as const) {
  test(`button labels stay on one line: ${lang}`, async ({ page }) => {
    await fakeRelay(page)
    await page.setViewportSize({ width: 360, height: 740 })
    await withSettings(page, { lang })
    await page.context().grantPermissions(['geolocation'])
    await page.context().setGeolocation({ latitude: 14.65, longitude: 121.1 })
    await page.goto('/safe/')
    const wrapped = (what: string) => page.locator('main .btn').evaluateAll((all) => all.flatMap((el) => {
      const words = [...el.childNodes].find((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim())
      if (!words) return []
      const range = document.createRange()
      range.selectNodeContents(words)
      const lines = new Set([...range.getClientRects()].map((box) => Math.round(box.top)))
      return lines.size > 1 ? [words.textContent] : []
    })).then((found) => expect(found, what).toEqual([]))
    await page.locator('#tab-circle').click()
    await wrapped('start')
    await page.reload()
    await page.locator('#tab-circle').click()
    await page.locator('main .btn-main').click()
    await page.locator('#circle-name').fill('Ana')
    await page.locator('input[name="circle-status"]').first().check()
    await page.locator('main .btn-main').click()
    await expect(page.getByRole('article')).toBeVisible()
    await wrapped('sharing')
  })
}

test('the street of houses says who needs help first, then who has been quiet', async ({ page }) => {
  const relay = await fakeRelay(page)
  await page.clock.install({ time: NOON })
  await withSettings(page)
  await startCircle(page)
  const headline = (text: string) => page.getByRole('heading', { name: text, exact: true })
  await expect(headline('No one here yet.')).toBeVisible()
  await addMember(page, relay, { at: NOON, statusAt: NOON - HOUR })
  await expect(headline('Everyone has checked in.')).toBeVisible()
  // The phone is still sending its location, but Cora has not said anything for hours.
  await addMember(page, relay, { name: 'Cora', at: NOON, statusAt: NOON - 5 * HOUR })
  await expect(headline('No recent word: Cora')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Cora/ }).locator('[data-part="lit"]')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Ben/ }).locator('[data-part="lit"]')).toHaveCount(1)
  await addMember(page, relay, { name: 'Dindo', status: 'need_assistance', at: NOON, statusAt: NOON })
  await expect(headline('Needs help: Dindo')).toBeVisible()
  await expect(page.getByRole('article').first()).toContainText('Dindo')
  await page.getByRole('button', { name: /^Cora/ }).click()
  await expect(page.getByRole('article').filter({ hasText: 'Cora' })).toBeFocused()
})
