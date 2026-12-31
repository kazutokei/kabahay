import { existsSync, readFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname, join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { withSettings } from './helpers'

/** The real site behind a small server that can publish a "new release": new pages and a new service worker. */
let server: Server
let site = ''
let release = 1
const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' }
test.beforeEach(async () => {
  release = 1
  server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url!, 'http://localhost').pathname)
    const file = join('out', path.endsWith('/') ? `${path}index.html` : path)
    if (!existsSync(file)) return res.writeHead(404).end()
    let body: Buffer | string = readFileSync(file)
    if (file.endsWith('.html')) body = body.toString().replace('<head>', `<head><meta name="release" content="${release}">`)
    if (path === '/sw.js') body = body.toString().replace("VERSION = '", `VERSION = 'r${release}-`)
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(body)
  })
  await new Promise<void>((done) => server.listen(0, done))
  site = `http://localhost:${(server.address() as AddressInfo).port}`
})
test.afterEach(() => {
  server.closeAllConnections()
  server.close()
})

const shown = (page: Page) => page.locator('meta[name="release"]').getAttribute('content').catch(() => null)
const waiting = (page: Page) => page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting).catch(() => false)
async function install(page: Page) {
  await withSettings(page)
  await page.goto(`${site}/`)
  await expect(page.getByText('Ready to use offline')).toBeVisible()
  expect(await shown(page)).toBe('1')
}

test('opening the app again brings the new version, without closing every tab', async ({ page }) => {
  await install(page)
  release = 2
  await page.reload()
  await expect.poll(() => shown(page), { timeout: 8_000 }).toBe('2')
})

test('a new version never interrupts someone typing, and arrives on the next refresh', async ({ page }) => {
  await install(page)
  await page.goto(`${site}/safe/`)
  await page.getByLabel('Your name').fill('Ana')
  await page.getByLabel('Your name').press('End')
  release = 2
  await page.evaluate(async () => void (await (await navigator.serviceWorker.getRegistration())!.update()))
  await expect.poll(() => waiting(page), { timeout: 8_000 }).toBe(true)
  await page.waitForTimeout(500)
  await expect(page.getByLabel('Your name')).toHaveValue('Ana')
  expect(await shown(page)).toBe('1')
  await page.reload()
  await expect.poll(() => shown(page), { timeout: 8_000 }).toBe('2')
})

test('with the app open in two tabs, neither is switched', async ({ page, context }) => {
  await install(page)
  const other = await context.newPage()
  await other.goto(`${site}/reports/`)
  release = 2
  await page.reload()
  await expect.poll(() => waiting(page), { timeout: 8_000 }).toBe(true)
  await page.reload()
  await page.waitForTimeout(1000)
  expect(await shown(page)).toBe('1')
  expect(await shown(other)).toBe('1')
})
