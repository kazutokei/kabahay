import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import encodeQR from 'qr'
import decodeQR from 'qr/decode.js'
import { formatInviteCode, formatInviteLink, generateCircleKey, parseCircleInvite, randomToken } from '../../src/lib/circle-crypto'
import { savedForOffline, withSettings } from './helpers'

const picture = (text: string) => `data:image/svg+xml,${encodeURIComponent(encodeQR(text, 'svg', { ecc: 'medium' }).replace('<svg', '<svg width="400" height="400"'))}`
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('kabahay.circle.v1') ?? 'null'))
type Fake = { camera?: MediaStream; show(src: string): Promise<void> }

/** A camera that sees whatever QR code the test holds up, or one that will not open. */
async function fakeCamera(page: Page, refuse?: string) {
  await page.addInitScript((name) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 1280, height: 720 })
    const ctx = canvas.getContext('2d')!
    let held: HTMLImageElement | null = null
    setInterval(() => {
      ctx.fillStyle = '#777'
      ctx.fillRect(0, 0, 1280, 720)
      if (held) ctx.drawImage(held, 440, 160)
    }, 50)
    const fake = {
      async show(src: string) {
        const img = new Image()
        img.src = src
        await img.decode()
        held = img
      },
    } as Fake
    Object.assign(window, { fake })
    navigator.mediaDevices.getUserMedia = async () => {
      if (name) throw new DOMException('no', name)
      return (fake.camera = canvas.captureStream(20))
    }
  }, refuse)
}
const hold = (page: Page, text: string) => page.evaluate((src) => (window as unknown as { fake: Fake }).fake.show(src), picture(text))
const cameraOn = (page: Page) => page.evaluate(() => (window as unknown as { fake: Fake }).fake.camera?.getTracks().some((t) => t.readyState === 'live') ?? false)

async function openCircle(page: Page) {
  await page.goto('/safe/')
  await page.getByRole('tab', { name: 'My Circle' }).click()
}
const scan = (page: Page) => page.getByRole('button', { name: 'Scan QR code' })

/** Reads the code from the screen's own pixels, as another phone would. */
async function readScreen(page: Page) {
  const shot = (await page.screenshot({ scale: 'css' })).toString('base64')
  const image = await page.evaluate(async (data) => {
    const img = new Image()
    img.src = `data:image/png;base64,${data}`
    await img.decode()
    const ctx = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }).getContext('2d')!
    ctx.drawImage(img, 0, 0)
    return { width: img.width, height: img.height, data: [...ctx.getImageData(0, 0, img.width, img.height).data] }
  }, shot)
  return decodeQR({ ...image, data: new Uint8ClampedArray(image.data) })
}

test.beforeEach(({ page }) => page.context().route('**/v1/circles/**', (route) => route.fulfill({ json: { members: [] } })))

for (const theme of ['light', 'dark']) {
  test(`with no signal, the QR code on screen holds the whole invite, ${theme}`, async ({ page, context }) => {
    await withSettings(page, { theme })
    await savedForOffline(page)
    await page.reload()
    await context.setOffline(true)
    await openCircle(page)
    await page.getByRole('button', { name: 'Start a circle' }).click()
    const button = page.getByRole('button', { name: 'Show QR code' })
    await button.click()
    await expect(page.getByRole('img', { name: 'QR code for joining this circle' })).toBeInViewport({ ratio: 1 })
    const { circleId, secretKey } = await saved(page)
    expect(parseCircleInvite(await readScreen(page))).toEqual({ circleId, secretKey })
    await page.getByRole('button', { name: 'Hide QR code' }).click()
    await expect(page.getByRole('img', { name: 'QR code for joining this circle' })).toHaveCount(0)
    await expect(button).toBeFocused()
  })
}

test('with no signal, scanning a QR code joins and turns the camera off', async ({ page, context }) => {
  await fakeCamera(page)
  await withSettings(page)
  await savedForOffline(page)
  await page.reload()
  await context.setOffline(true)
  await openCircle(page)
  await scan(page).click()
  await expect.poll(() => cameraOn(page)).toBe(true)
  const id = randomToken(18)
  const key = generateCircleKey()
  await hold(page, formatInviteLink('https://example.org', id, key))
  await expect(page.getByLabel('Your name')).toBeVisible()
  expect(await saved(page)).toMatchObject({ circleId: id, secretKey: key, sharing: false })
  expect(await cameraOn(page)).toBe(false)
})

test('another kind of QR code is refused, and scanning goes on', async ({ page }) => {
  await fakeCamera(page)
  await withSettings(page)
  await openCircle(page)
  await scan(page).click()
  await expect.poll(() => cameraOn(page)).toBe(true)
  await hold(page, 'https://example.org/menu')
  await expect(page.getByText('This is not a circle invite.')).toBeVisible()
  expect(await saved(page)).toBeNull()
  // The Android app has no web address, so its QR code holds the plain code.
  await hold(page, formatInviteCode(randomToken(18), generateCircleKey()))
  await expect(page.getByLabel('Your name')).toBeVisible()
})

test('the camera goes off on Cancel, on changing tabs, and when the app is hidden', async ({ page }) => {
  await fakeCamera(page)
  await withSettings(page)
  await openCircle(page)
  const ways = [
    () => page.getByRole('button', { name: 'Cancel' }).click(),
    () => page.getByRole('tab', { name: 'Send update' }).click(),
    () => page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
    }),
  ]
  for (const close of ways) {
    await page.getByRole('tab', { name: 'My Circle' }).click()
    await scan(page).click()
    await expect(page.locator('video')).toBeVisible()
    await expect.poll(() => cameraOn(page)).toBe(true)
    await close()
    await expect.poll(() => cameraOn(page)).toBe(false)
  }
  await expect(scan(page)).toBeVisible()
})

for (const [why, text] of [['NotAllowedError', 'KaBahay is not allowed to use the camera.'], ['NotFoundError', 'The camera did not open.']]) {
  test(`${why}: says what to do, and the invite can still be pasted`, async ({ page }) => {
    await fakeCamera(page, why)
    await withSettings(page)
    await openCircle(page)
    await scan(page).click()
    await expect(page.getByRole('alert').filter({ hasText: text })).toBeVisible()
    await page.getByLabel('Invite link or code').fill(formatInviteCode(randomToken(18), generateCircleKey()))
    await page.getByRole('button', { name: 'Join circle' }).click()
    await expect(page.getByLabel('Your name')).toBeVisible()
  })
}

for (const theme of ['light', 'dark']) {
  test(`WCAG AA, 44px targets and a narrow phone: QR invites, ${theme}`, async ({ page }) => {
    await fakeCamera(page)
    await withSettings(page, { theme })
    await page.setViewportSize({ width: 320, height: 640 })
    const check = async (what: string) => {
      await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))))
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
      expect(violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')}`)), what).toEqual([])
      const small = await page.locator('main :is(button, a, input:not([type=radio]))').evaluateAll((all) =>
        all.filter((el) => el.getBoundingClientRect().height > 0 && el.getBoundingClientRect().height < 43.5).map((el) => el.textContent))
      expect(small, what).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth), what).toBeLessThanOrEqual(320)
    }
    await openCircle(page)
    await scan(page).click()
    await expect.poll(() => cameraOn(page)).toBe(true)
    await check('scanning')
    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(scan(page)).toBeFocused()
    await page.getByRole('button', { name: 'Start a circle' }).click()
    await page.getByRole('button', { name: 'Show QR code' }).click()
    await expect(page.getByRole('img', { name: 'QR code for joining this circle' })).toBeVisible()
    await check('showing the code')
  })
}
