import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { JSDOM } from 'jsdom'
import { describe, expect, it } from 'vitest'
import { encodeCheckIn } from '@/lib/checkin'

describe('standalone status card', () => {
  execFileSync(process.execPath, ['scripts/build-card.mjs'])
  const html = readFileSync('public/card.html', 'utf8')

  it('stays under 20 KB and makes no external requests', () => {
    expect(Buffer.byteLength(html, 'utf8')).toBeLessThan(20_480)
    expect(html).not.toMatch(/https?:\/\//i)
    expect(html).not.toMatch(/<link[^>]+rel=["']stylesheet/i)
    expect(html).not.toMatch(/<script[^>]+src=/i)
  })

  it('renders hostile HTML in a name as plain text', () => {
    const hash = '#' + encodeCheckIn({
      name: '<img src=x onerror=alert(1)>',
      place: 'Brgy. Lahug, Cebu City',
      status: 'safe_home',
      lang: 'en',
      at: Date.now() - 60_000,
    })
    const dom = new JSDOM(html, { url: `https://silong.example/card.html${hash}`, runScripts: 'dangerously' })
    expect(dom.window.document.querySelector('img')).toBeNull()
    expect(dom.window.document.getElementById('headline')?.textContent).toContain('<img src=x onerror=alert(1)>')
    dom.window.close()
  })

  it('shows a clear message for broken links and flags cards over 24 hours old', () => {
    const broken = new JSDOM(html, { url: 'https://silong.example/card.html#1.cut', runScripts: 'dangerously' })
    expect(broken.window.document.getElementById('headline')?.textContent).toBe('This link is broken')
    broken.window.close()

    const oldHash = '#' + encodeCheckIn({
      name: 'Kent',
      place: 'Brgy. Lahug, Cebu City',
      status: 'need_assistance',
      lang: 'en',
      at: Date.now() - 26 * 3_600_000,
    })
    const oldDom = new JSDOM(html, { url: `https://silong.example/card.html${oldHash}`, runScripts: 'dangerously' })
    expect(oldDom.window.document.body.textContent).toContain('Check the date: this is over 24 hours old.')
    expect(oldDom.window.document.body.textContent).toContain('Silong does not alert rescuers.')
    expect(oldDom.window.document.querySelector('a[href="tel:911"]')).not.toBeNull()
    oldDom.window.close()
  })
})
