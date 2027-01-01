import { expect, test, type Page } from '@playwright/test'
import { savedForOffline, withSettings } from './helpers'

const PEOPLE = [{ name: 'Mama', phone: '+639171234567' }, { name: 'Kuya Jun', phone: '+639181234567' }]
const start = async (page: Page, people: object[] = []) => {
  await withSettings(page)
  await page.addInitScript((p) => {
    if (sessionStorage.getItem('started')) return
    sessionStorage.setItem('started', '1')
    localStorage.setItem('kabahay.name.v1', 'Kent')
    if (p.length) localStorage.setItem('kabahay.people.v1', JSON.stringify(p))
  }, people)
}
const makeMessage = async (page: Page) => {
  await page.getByRole('radio', { name: 'Safe at home' }).check()
  await page.getByRole('button', { name: 'Share how I am' }).click()
}

test('add someone before the storm, then text them with no connection', async ({ page, context }) => {
  await start(page)
  await savedForOffline(page)
  await page.goto('/safe/')
  await context.setOffline(true)
  await page.getByRole('tab', { name: 'My people' }).click()
  await page.getByRole('button', { name: 'Add someone to text' }).click()
  await expect(page.getByLabel('Their name')).toBeFocused()
  await page.getByRole('button', { name: 'Save person' }).click()
  await expect(page.getByText('Fill this in.')).toBeVisible()
  await page.getByLabel('Their name').fill('Mama')
  await page.getByLabel('Mobile number').fill('8123 4567')
  await page.getByLabel('Mobile number').press('Enter')
  await expect(page.getByText('Enter a mobile number, like 0917 123 4567.')).toBeVisible()
  await expect(page.getByLabel('Mobile number')).toBeFocused()
  await page.getByLabel('Mobile number').fill('0917-123-4567')
  await page.getByRole('button', { name: 'Save person' }).click()
  await expect(page.getByText('0917 123 4567')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Add someone to text' })).toBeFocused()

  await page.reload()
  await makeMessage(page)
  const text = page.getByRole('link', { name: 'Text Mama' })
  const message = await page.locator('#safe-output').inputValue()
  expect(message).toContain('Kent is SAFE AT HOME')
  expect(await text.getAttribute('href')).toBe(`sms:+639171234567?&body=${encodeURIComponent(message)}`)
  // The test browser has no messaging app to open.
  await page.evaluate(() => document.addEventListener('click', (e) => e.preventDefault()))
  await text.click()
  await expect(page.getByText('Opened. Check there that it was sent.')).toBeVisible()
})

test('each person gets their own button, and they can be removed', async ({ page }) => {
  await start(page, PEOPLE)
  await page.goto('/safe/')
  await makeMessage(page)
  await expect(page.getByRole('link', { name: /^Text / })).toHaveCount(2)
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await page.getByRole('tab', { name: 'My people' }).click()
  await page.getByRole('button', { name: 'Remove Mama' }).click()
  await expect(page.getByText('Mama was removed.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Undo' })).toBeFocused()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('listitem').first()).toContainText('Mama')
  await expect(page.getByRole('button', { name: 'Undo' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Remove Mama' }).click()
  await page.reload()
  await page.getByRole('tab', { name: 'My people' }).click()
  await expect(page.getByText('Kuya Jun')).toBeVisible()
  await expect(page.getByText('Mama')).toHaveCount(0)
})

test('with nobody added, the message screen only offers to add someone', async ({ page }) => {
  await start(page)
  await page.goto('/safe/')
  await makeMessage(page)
  await expect(page.getByRole('heading', { name: 'Text my people' })).toHaveCount(0)
  await expect(page.getByText('A text can get through when data does not.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Choose from contacts' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Add someone to text' }).click()
  await page.getByLabel('Their name').fill('Ana')
  await page.getByLabel('Mobile number').fill('+971 50 123 4567')
  await page.getByRole('button', { name: 'Save person' }).click()
  await expect(page.getByRole('link', { name: 'Text Ana' })).toHaveAttribute('href', /^sms:\+971501234567\?&body=/)
})

test('phones that can share contacts may pick them, and the ones without a mobile number are pointed out', async ({ page }) => {
  await start(page)
  await page.addInitScript(() => Object.defineProperty(navigator, 'contacts', {
    configurable: true,
    value: { select: async () => [{ name: ['Tita Baby'], tel: ['(02) 8123 4567', '0917 123 4567'] }, { name: ['Office'], tel: ['(02) 8123 4567'] }] },
  }))
  await page.goto('/safe/')
  await page.getByRole('tab', { name: 'My people' }).click()
  await page.getByRole('button', { name: 'Choose from contacts' }).click()
  await expect(page.getByText('Tita Baby')).toBeVisible()
  await expect(page.getByText('Office')).toHaveCount(0)
  await expect(page.getByText('Someone you chose has no mobile number we can text.')).toBeVisible()
})

test('the list never leaves the phone, and Delete my data erases it', async ({ page }) => {
  const sent: string[] = []
  page.on('request', (r) => sent.push(`${r.url()} ${r.postData() ?? ''}`))
  await start(page, PEOPLE)
  await page.goto('/safe/')
  await makeMessage(page)
  await expect(page.getByRole('link', { name: 'Text Mama' })).toBeVisible()
  expect(sent.filter((s) => /9171234567|Mama/.test(s))).toEqual([])
  await page.evaluate(() => Object.keys(localStorage)).then((keys) => expect(keys).toContain('kabahay.people.v1'))
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Delete my data' }).click()
  await page.getByRole('button', { name: /^Yes, delete/ }).click()
  await expect.poll(() => page.evaluate(() => Object.keys(localStorage)).catch(() => ['loading'])).not.toContain('kabahay.people.v1')
  await expect.poll(() => page.evaluate(() => localStorage.getItem('kabahay.people.v1')).catch(() => 'loading')).toBeNull()
})

test('the three tabs work with the arrow keys, and go around', async ({ page }) => {
  await start(page)
  await page.goto('/safe/')
  const tab = (name: string) => page.getByRole('tab', { name })
  await tab('Send update').focus()
  for (const [key, name] of [['ArrowRight', 'My people'], ['ArrowRight', 'My Circle'], ['ArrowRight', 'Send update'], ['ArrowLeft', 'My Circle']]) {
    await page.keyboard.press(key)
    await expect(tab(name)).toBeFocused()
    await expect(tab(name)).toHaveAttribute('aria-selected', 'true')
  }
})
