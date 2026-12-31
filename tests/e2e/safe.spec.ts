import { expect, test } from '@playwright/test'
import { savedForOffline, withSettings } from './helpers'

test('creates and copies a check-in offline, and the card keeps details out of server requests', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await withSettings(page, { barangayId: 'lahug', lang: 'bisaya' })
  await savedForOffline(page)
  await page.goto('/safe/')

  await context.setOffline(true)
  await page.getByRole('radio', { name: 'Luwas sa balay' }).check()
  await page.getByLabel('Imong ngalan').fill('Kent')
  await page.getByText('Dugangi pa').click()
  await page.getByLabel('Baterya % sa phone (optional)').fill('42')
  await page.getByLabel('Note (optional)').fill('Walay kuryente, naay tubig.')
  await page.getByRole('button', { name: 'Ipahibalo akong kahimtang' }).click()

  await expect(page.getByText('Mabasa kini sa tanan nga naay link.')).toBeVisible()
  await page.getByRole('button', { name: 'Kopyaha ang mensahe' }).click()
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  expect(copied).toContain('[KABAHAY] Si Kent LUWAS, naa sa balay sa Brgy. Lahug, Cebu City (Batt: 42%,')
  expect(copied).toContain('Walay kuryente, naay tubig.')

  await page.getByRole('button', { name: 'I-share ang link' }).click()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(link).toContain('/card.html#1.')

  await context.setOffline(false)
  const cardRequests: string[] = []
  page.on('request', (r) => {
    if (r.url().includes('/card.html')) cardRequests.push(r.url())
  })
  await page.goto(link)
  await expect(page.getByRole('heading', { name: 'Luwas si Kent, naa sa balay' })).toBeVisible()
  await expect(page.getByText('Brgy. Lahug, Cebu City')).toBeVisible()
  await expect(page.getByText('42%')).toBeVisible()
  await expect(page.getByText('Walay kuryente, naay tubig.')).toBeVisible()
  expect(cardRequests.length).toBeGreaterThan(0)
  for (const url of cardRequests) {
    expect(url).not.toContain('Kent')
    expect(url).not.toContain('Lahug')
    expect(url).not.toContain('kuryente')
  }
})

test('when copying is blocked, the message is selected so the person can copy it', async ({ page }) => {
  await withSettings(page)
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.reject(new Error('blocked')) },
      configurable: true,
    })
  })
  await page.goto('/safe/')
  await page.getByRole('radio', { name: 'Safe at home' }).check()
  await page.getByLabel('Your name').fill('Ana')
  await page.getByRole('button', { name: 'Share how I am' }).click()
  await page.getByRole('button', { name: 'Copy message' }).click()
  await expect(page.getByText('Copying is blocked. The text is selected so you can copy it yourself.')).toBeVisible()
  const selected = await page.evaluate(() => {
    const el = document.activeElement as HTMLTextAreaElement | null
    return el ? el.value.slice(el.selectionStart ?? 0, el.selectionEnd ?? 0) : ''
  })
  expect(selected).toContain('[KABAHAY] Ana is SAFE AT HOME')
})

test('Need Assistance warns that KaBahay does not alert rescuers and shows 911 in the form and on the card', async ({ page }) => {
  await withSettings(page)
  await page.goto('/safe/')
  await page.getByLabel('Your name').fill('Marco')
  await page.getByRole('radio', { name: 'I need help' }).check()
  await expect(page.getByText('KaBahay does not alert rescuers.')).toBeVisible()
  await expect(page.locator('main').getByRole('link', { name: 'Call 911' })).toHaveAttribute('href', 'tel:911')

  await page.getByRole('button', { name: 'Make a message to send' }).click()
  await expect(page.getByText('KaBahay does not alert rescuers.')).toBeVisible()
  await expect(page.locator('main').getByRole('link', { name: 'Call 911' })).toHaveAttribute('href', 'tel:911')

  const href = await page.getByRole('link', { name: 'Open status card' }).getAttribute('href')
  expect(href).toMatch(/^http:\/\/localhost:4173\/card\.html#1\./)
  await page.goto(href!)
  await expect(page.locator('body')).toHaveAttribute('data-tone', 'help')
  await expect(page.getByText('KaBahay does not alert rescuers.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Call 911' })).toHaveAttribute('href', 'tel:911')
})

test('auto-fills battery when available without overwriting typed text, and remembers only the name', async ({ page }) => {
  await withSettings(page)
  await page.addInitScript(() => {
    ;(navigator as Navigator & { getBattery?: () => Promise<{ level: number }> }).getBattery = () => Promise.resolve({ level: 0.67 })
  })
  await page.goto('/safe/')
  await expect(page.getByText('Batt: 67%')).toBeVisible()
  await page.getByText('Add more').click()
  await expect(page.getByLabel('Phone battery % (optional)')).toHaveValue('67')
  await page.getByRole('radio', { name: 'Safe at home' }).check()
  await page.getByLabel('Your name').fill('Lina')
  await page.getByLabel('Note (optional)').fill('Do not save this note')
  await page.getByRole('button', { name: 'Share how I am' }).click()

  await page.reload()
  await expect(page.getByText('Lina, Brgy. Tumana, Marikina City')).toBeVisible()
  await page.getByText('Add more').click()
  await expect(page.getByLabel('Note (optional)')).toHaveValue('')
})

test('nothing is chosen at first, so nobody sends the wrong thing by accident', async ({ page }) => {
  await withSettings(page)
  await page.goto('/safe/')
  await expect(page.getByRole('radio')).toHaveCount(4)
  for (const choice of await page.getByRole('radio').all()) await expect(choice).not.toBeChecked()
  await page.getByRole('button', { name: 'Share how I am' }).click()
  await expect(page.getByText('Choose how you are first.')).toBeVisible()
  await expect(page.getByRole('radio').first()).toBeFocused()
  await expect(page.locator('#safe-output')).toHaveCount(0)
})

test('two taps are enough once the name is known, and it can be changed', async ({ page }) => {
  await withSettings(page)
  await page.addInitScript(() => localStorage.setItem('kabahay.name.v1', 'Kent'))
  await page.goto('/safe/')
  await expect(page.getByLabel('Your name')).toHaveCount(0)
  await page.getByRole('radio', { name: 'Safe at home' }).check()
  await page.getByRole('button', { name: 'Share how I am' }).click()
  await expect(page.locator('#safe-output')).toHaveValue(/Kent is SAFE AT HOME in Brgy\. Tumana, Marikina City/)
  await expect(page.getByRole('heading', { name: 'Kent is safe at home' })).toBeFocused()
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await page.getByRole('button', { name: 'Change' }).click()
  await page.getByLabel('Your name').fill('Ana')
  await page.getByLabel('Where you are').fill('Lola\'s house')
  await page.getByRole('button', { name: 'Share how I am' }).click()
  await expect(page.locator('#safe-output')).toHaveValue(/Ana is SAFE AT HOME in Lola's house/)
})

test('I need help puts Call 911 first', async ({ page }) => {
  await withSettings(page)
  await page.goto('/safe/')
  await page.getByRole('radio', { name: 'I need help' }).check()
  const actions = page.locator('form :is(a, button)')
  await expect(actions.first()).toHaveAttribute('href', 'tel:911')
  await expect(actions.first()).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('button', { name: 'Make a message to send' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Share how I am' })).toHaveCount(0)
})

test('Add more keeps what was typed, and opens by itself for a mistake inside', async ({ page }) => {
  await withSettings(page)
  await page.goto('/safe/')
  await page.getByRole('radio', { name: 'Safe at home' }).check()
  await page.getByLabel('Your name').fill('Ana')
  const more = page.getByText('Add more')
  const battery = page.getByLabel('Phone battery % (optional)')
  await expect(battery).toBeHidden()
  await more.click()
  await battery.fill('150')
  await page.getByLabel('Note (optional)').fill('Upstairs')
  await more.click()
  await expect(battery).toBeHidden()
  await page.getByRole('button', { name: 'Share how I am' }).click()
  await expect(battery).toBeFocused()
  await expect(page.getByText('Enter a number from 0 to 100.')).toBeVisible()
  await expect(page.getByLabel('Note (optional)')).toHaveValue('Upstairs')
})

for (const width of [360, 412, 1280]) {
  test(`each picture is whole and clear of the words: ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await withSettings(page)
    await page.goto('/safe/')
    await expect(page.locator('.choice [data-part="figure"]')).toHaveCount(4)
    for (const choice of await page.locator('.choice').all()) {
      const card = (await choice.boundingBox())!
      const figure = (await choice.locator('[data-part="figure"]').boundingBox())!
      const words = await choice.locator('.title').evaluate((el) => {
        const range = document.createRange()
        range.selectNodeContents(el)
        return range.getBoundingClientRect().right
      })
      expect(figure.y).toBeGreaterThanOrEqual(card.y - 1)
      expect(figure.x + figure.width).toBeLessThanOrEqual(card.x + card.width + 1)
      expect(words).toBeLessThanOrEqual(figure.x + 1)
    }
  })
}

test('safe somewhere else asks where, instead of using the home barangay', async ({ page }) => {
  await withSettings(page)
  await page.goto('/safe/')
  await page.getByRole('radio', { name: 'Safe somewhere else' }).check()
  await page.getByLabel('Your name').fill('Ana')
  const where = page.getByLabel('Where you are')
  await expect(where).toHaveValue('')
  await page.getByRole('button', { name: 'Share how I am' }).click()
  await expect(where).toBeFocused()
  await where.fill('Ateneo dorm')
  // The other place must not follow them home.
  await page.getByRole('radio', { name: 'Safe at home' }).check()
  await expect(page.getByText('Brgy. Tumana, Marikina City')).toBeVisible()
  await page.getByRole('radio', { name: 'Safe somewhere else' }).check()
  await page.getByRole('button', { name: 'Share how I am' }).click()
  await expect(page.getByLabel('Message to send')).toHaveValue(/Ana is SAFE AWAY FROM HOME, at Ateneo dorm/)
  const link = await page.getByRole('link', { name: 'Open status card' }).getAttribute('href')
  await page.goto(link!)
  await expect(page.getByRole('heading', { name: 'Ana is safe, away from home' })).toBeVisible()
})

test('someone without a circle is pointed to it, and the line goes once they have one', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await withSettings(page)
  await page.goto('/safe/')
  const hint = page.getByRole('button', { name: 'Set up your circle before the storm' })
  expect((await hint.boundingBox())!.height).toBeLessThan(50)
  await hint.click()
  await expect(page.getByRole('tab', { name: 'My Circle' })).toBeFocused()
  await expect(page.getByRole('tab', { name: 'My Circle' })).toHaveAttribute('aria-selected', 'true')
  await page.getByRole('button', { name: 'Start a circle' }).click()
  await page.getByRole('tab', { name: 'Send update' }).click()
  await expect(page.getByRole('radio', { name: 'Safe at home' })).toBeVisible()
  await expect(hint).toHaveCount(0)
})
