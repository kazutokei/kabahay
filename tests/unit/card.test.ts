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
    // The map is a link the reader may tap. Nothing loads by itself.
    expect(html.replace('https://www.openstreetmap.org/?', '')).not.toMatch(/https?:\/\//i)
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
    const dom = new JSDOM(html, { url: `https://kabahay.example/card.html${hash}`, runScripts: 'dangerously' })
    expect(dom.window.document.querySelector('img')).toBeNull()
    expect(dom.window.document.getElementById('headline')?.textContent).toContain('<img src=x onerror=alert(1)>')
    dom.window.close()
  })

  it('shows a clear message for broken links and flags cards over 24 hours old', () => {
    const broken = new JSDOM(html, { url: 'https://kabahay.example/card.html#1.cut', runScripts: 'dangerously' })
    expect(broken.window.document.getElementById('headline')?.textContent).toBe('This link is broken')
    broken.window.close()

    const oldHash = '#' + encodeCheckIn({
      name: 'Kent',
      place: 'Brgy. Lahug, Cebu City',
      status: 'need_assistance',
      lang: 'en',
      at: Date.now() - 26 * 3_600_000,
    })
    const oldDom = new JSDOM(html, { url: `https://kabahay.example/card.html${oldHash}`, runScripts: 'dangerously' })
    expect(oldDom.window.document.getElementById('app')?.textContent).toContain('Check the date: this is over 24 hours old.')
    expect(oldDom.window.document.getElementById('app')?.textContent).toContain('KaBahay does not alert rescuers.')
    expect(oldDom.window.document.querySelector('a[href="tel:911"]')).not.toBeNull()
    oldDom.window.close()
  })

  const open = (at: number, note = '') => {
    const hash = '#' + encodeCheckIn({ name: 'Ana', place: 'Brgy. Lahug, Cebu City', status: 'safe_home', lang: 'en', at, note })
    return new JSDOM(html, { url: `https://kabahay.example/card.html${hash}`, runScripts: 'dangerously' })
  }

  it('opens the map in any browser, since computers and iPhones ignore geo: links', () => {
    const hash = '#' + encodeCheckIn({ name: 'Ana', place: 'Tumana', status: 'need_assistance', lang: 'en', at: Date.now(), lat: 14.65, lng: 121.1 })
    const dom = new JSDOM(html, { url: `https://kabahay.example/card.html${hash}`, runScripts: 'dangerously' })
    const link = dom.window.document.querySelector<HTMLAnchorElement>('a[target="_blank"]')
    expect(link?.href).toBe('https://www.openstreetmap.org/?mlat=14.65&mlon=121.1#map=16/14.65/121.1')
    expect(link?.rel).toBe('noreferrer')
    dom.window.close()
  })

  it('warns when the sender\'s time is in the future, instead of saying "just now"', () => {
    const dom = open(Date.now() + 8 * 3_600_000)
    expect(dom.window.document.getElementById('app')?.textContent).toContain('Check the date: a phone clock may be wrong.')
    expect(dom.window.document.getElementById('app')?.textContent).not.toContain('just now')
    dom.window.close()
  })

  it('calls an impossible date a broken link', () => {
    const dom = open(1e300)
    expect(dom.window.document.getElementById('headline')?.textContent).toBe('This link is broken')
    dom.window.close()
  })

  it('keeps line breaks in the note', () => {
    const dom = open(Date.now(), 'Line 1\nLine 2')
    const note = [...dom.window.document.querySelectorAll('dd')].at(-1)!
    expect(dom.window.getComputedStyle(note).whiteSpace).toBe('pre-wrap')
    dom.window.close()
  })
})
