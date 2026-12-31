// Measures the finished build in a real browser. Run: npm run build && npm run sizes
import { chromium } from '@playwright/test'
import { spawn } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

const PORT = '4188'
const kb = (n) => `${(n / 1024).toFixed(1)} KB`
const server = spawn(process.execPath, ['scripts/serve.mjs'], { env: { ...process.env, PORT }, stdio: ['ignore', 'pipe', 'inherit'] })
await new Promise((ready) => server.stdout.once('data', ready))
const browser = await chromium.launch()

/** Bytes sent by KaBahay's own server on a first visit, gzip applied, before the offline download. */
async function firstLoad(path, lite) {
  const context = await browser.newContext({ serviceWorkers: 'block' })
  await context.route((url) => url.port !== PORT, (route) => route.abort())
  await context.addInitScript((s) => localStorage.setItem('kabahay.settings.v1', JSON.stringify(s)), {
    barangayId: 'tumana', barangayChosen: true, lang: 'en', lite, theme: 'light', mode: 'live', bisayaOffered: true, agreed: '2026-12-31', tourDone: true,
  })
  const page = await context.newPage()
  const cdp = await context.newCDPSession(page)
  await cdp.send('Network.enable')
  let bytes = 0
  cdp.on('Network.loadingFinished', (e) => (bytes += e.encodedDataLength))
  await page.goto(`http://localhost:${PORT}${path}`, { waitUntil: 'networkidle' })
  await context.close()
  return bytes
}

try {
  console.log('| Page | First visit | Ultra-Lite |\n|---|---|---|')
  for (const [name, path] of [['Home', '/'], ['Shelters', '/shelters/'], ['Reports', '/reports/'], ["I'm Safe", '/safe/']])
    console.log(`| ${name} | ${kb(await firstLoad(path, false))} | ${kb(await firstLoad(path, true))} |`)
  const files = JSON.parse(readFileSync('out/sw.js', 'utf8').match(/const FILES = (\[.*\])/)[1])
  const size = files.reduce((sum, url) => {
    const file = join('out', url.endsWith('/') ? `${url}index.html` : url)
    if (!existsSync(file)) throw new Error(`${url} is missing`)
    const body = readFileSync(file)
    return sum + (/\.(png|woff2)$/.test(file) ? body.length : gzipSync(body).length)
  }, 0)
  const card = readFileSync('out/card.html')
  console.log(`\nWhole app saved for offline: ${kb(size)} (${files.length} files)`)
  console.log(`Status card: ${kb(card.length)}, or ${kb(gzipSync(card).length)} compressed`)
} finally {
  await browser.close()
  server.kill()
}
