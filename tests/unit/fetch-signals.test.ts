import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { getBarangay } from '@/lib/places'
import { matchSignalForBarangay, type SignalsFeed } from '@/lib/signals'
import { parseBulletinPage, splitAreas } from '../../scripts/fetch-signals.mjs'

// Copies of PAGASA's own bulletin page, saved during real storms (Internet Archive) and on a calm day.
const page = (name: string) => readFileSync(`tests/fixtures/pagasa-${name}.html`, 'utf8')
const rosal = page('rosal-2026-10-22')
const ROSAL_TIME = Date.parse('2026-10-22T13:14:00+08:00')

describe('parseBulletinPage', () => {
  test('a calm day is an empty list, because PAGASA says so in words', () => {
    expect(parseBulletinPage(page('none-2027-01-01'), Date.now())).toEqual([])
  })

  test('Super Typhoon Rosal: name, number, Philippine time and both signals', () => {
    const [b, ...others] = parseBulletinPage(rosal, ROSAL_TIME)
    expect(others).toEqual([])
    expect(b).toMatchObject({ cyclone: 'Super Typhoon Rosal', bulletinNumber: 'Tropical Cyclone Bulletin #9', issuedAt: '2026-10-22T03:00:00.000Z' })
    expect(b.signals.map((s) => s.level)).toEqual([2, 1])
    expect(b.signals[0].areas).toEqual(['Batanes', 'the northeastern portion of Babuyan Islands (Babuyan Is.)'])
  })

  test('Typhoon Inday: areas with town lists stay whole', () => {
    const [b] = parseBulletinPage(page('inday-2026-07-09'), Date.parse('2026-07-09T07:00:00+08:00'))
    expect(b.signals).toHaveLength(1)
    expect(b.signals[0].areas).toContain('Isabela')
    expect(b.signals[0].areas).toContain('the northern portion of Aurora (Dilasag, Casiguran)')
    expect(b.signals[0].areas.at(-1)).toMatch(/^the northern and central portions of Catanduanes \(Pandan, .*San Miguel\)$/)
  })

  test('a storm with no signal raised counts only when PAGASA says it', () => {
    const cut = rosal.replace(/<th colspan="2" class="signalno[\s\S]*?Affected Areas[\s\S]*?<\/td>\s*<td>[\s\S]*?<\/td>/g, '')
    expect(() => parseBulletinPage(cut, ROSAL_TIME)).toThrow()
    const said = cut.replace('Issued at', 'No Wind Signal is currently hoisted. Issued at')
    expect(parseBulletinPage(said, ROSAL_TIME)[0].signals).toEqual([])
  })

  test('anything unexpected is an error, never "no signal"', () => {
    const bad: [string, string, number?][] = [
      ['an error page', '<html><body>Service unavailable</body></html>'],
      ['an empty page', ''],
      ['"no active" only inside a comment', page('none-2027-01-01').replace('<h3>', '<!--<h3>').replace('</h3>', '</h3>-->')],
      ['a signal whose number and picture differ', rosal.replace('tcws2.png', 'tcws3.png')],
      ['a signal heading in a new format', rosal.replace('class="signalno1"', 'class="tcws-one"')],
      ['a signal with no areas', rosal.replace('Batanes and the northeastern portion of Babuyan Islands (Babuyan Is.)', '-')],
      ['an unreadable time', rosal.replaceAll('Issued at 11:00 am', 'Issued at noon')],
      ['a bulletin more than a day old', rosal, ROSAL_TIME + 26 * 3_600_000],
    ]
    for (const [why, html, now = ROSAL_TIME] of bad) expect(() => parseBulletinPage(html, now), why).toThrow()
  })

  test('two storms at once are both read', () => {
    const tab = /<li role="presentation"[\s\S]*?<\/li>/.exec(rosal)![0]
    const start = rosal.indexOf('<div role="tabpanel"')
    const second = rosal.slice(start).replace('tcwb-1', 'tcwb-2').replace('class="signalno2"', 'class="signalno4"').replace('tcws2.png', 'tcws4.png')
    const both = rosal.replace(tab, tab + tab.replace('#tcwb-1', '#tcwb-2').replace('Rosal', 'Samuel')) + second
    const read = parseBulletinPage(both, ROSAL_TIME)
    expect(read.map((b) => b.cyclone)).toEqual(['Super Typhoon Rosal', 'Super Typhoon Samuel'])
    expect(read[1].signals[0].level).toBe(4)
  })
})

test('splitAreas breaks at commas and "and", but not inside town lists or "northern and central"', () => {
  expect(splitAreas('Metro Manila, Rizal, the northern and central portions of Cebu (Bogo City, Cebu City and Danao City), and Bohol')).toEqual([
    'Metro Manila', 'Rizal', 'the northern and central portions of Cebu (Bogo City, Cebu City and Danao City)', 'Bohol',
  ])
  expect(() => splitAreas('the northern portion of Cebu (Bogo City, Bohol')).toThrow()
})

test('from PAGASA page to barangay: Rosal raised nothing in our nine barangays', () => {
  const feed: SignalsFeed = { ok: true, checkedAt: new Date(ROSAL_TIME).toISOString(), sourceUrl: '', bulletins: parseBulletinPage(rosal, ROSAL_TIME) as SignalsFeed['bulletins'] }
  for (const id of ['tumana', 'ermita', 'bagong-silangan', 'lahug', 'tabunok', 'carmen']) expect(matchSignalForBarangay(feed, getBarangay(id), ROSAL_TIME).status, id).toBe('none')
})
