import { describe, expect, test } from 'vitest'
import { getBarangay } from '@/lib/places'
import { matchSignalForBarangay, PAGASA_URL, type SignalsFeed } from '@/lib/signals'

const NOW = Date.UTC(2026, 11, 31, 8, 0)

function feed(patch: Partial<SignalsFeed> = {}): SignalsFeed {
  return {
    ok: true,
    checkedAt: new Date(NOW - 10 * 60_000).toISOString(),
    sourceUrl: PAGASA_URL,
    bulletins: [],
    ...patch,
  }
}

describe('matchSignalForBarangay', () => {
  test('never claims "no signal" when feed is missing, failed, or stale', () => {
    const tumana = getBarangay('tumana')
    expect(matchSignalForBarangay(null, tumana, NOW).status).toBe('unverified')
    expect(matchSignalForBarangay(feed({ ok: false }), tumana, NOW).status).toBe('unverified')
    expect(matchSignalForBarangay(feed({ checkedAt: new Date(NOW - 7 * 3_600_000).toISOString() }), tumana, NOW).status).toBe('unverified')
  })

  test('returns "none" when feed is verified and fresh with no matching signal', () => {
    const res = matchSignalForBarangay(feed(), getBarangay('tumana'), NOW)
    expect(res.status).toBe('none')
  })

  test('matches Metro Manila / NCR and province aliases and picks highest signal', () => {
    const sample = feed({
      bulletins: [
        {
          cyclone: 'Typhoon Karina',
          bulletinNumber: 'Tropical Cyclone Bulletin #12',
          issuedAt: new Date(NOW - 30 * 60_000).toISOString(),
          sourceUrl: 'https://www.pagasa.dost.gov.ph/bulletin/12',
          signals: [
            { level: 2, areas: ['Bulacan', 'Metro Manila'] },
            { level: 3, areas: ['Marikina', 'Rizal'] },
            { level: 1, areas: ['Cebu'] },
          ],
        },
      ],
    })

    const tumana = matchSignalForBarangay(sample, getBarangay('tumana'), NOW)
    expect(tumana).toMatchObject({ status: 'signal', level: 3, cyclone: 'Typhoon Karina', bulletinNumber: 'Tropical Cyclone Bulletin #12' })

    const ermita = matchSignalForBarangay(sample, getBarangay('ermita'), NOW)
    expect(ermita).toMatchObject({ status: 'signal', level: 2 })

    const lahug = matchSignalForBarangay(sample, getBarangay('lahug'), NOW)
    expect(lahug).toMatchObject({ status: 'signal', level: 1 })

    const carmen = matchSignalForBarangay(sample, getBarangay('carmen'), NOW)
    expect(carmen.status).toBe('none')
  })
})
