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

  const under = (id: string, ...signals: SignalsFeed['bulletins'][number]['signals']) =>
    matchSignalForBarangay(
      feed({ bulletins: [{ cyclone: 'Typhoon Test', bulletinNumber: '#1', issuedAt: new Date(NOW).toISOString(), sourceUrl: PAGASA_URL, signals }] }),
      getBarangay(id),
      NOW,
    )

  test('places that only share a name do not match', () => {
    // Quezon province is not Quezon City, Cagayan province is not Cagayan de Oro, and many towns are called Carmen or Talisay.
    expect(under('bagong-silangan', { level: 3, areas: ['Quezon', 'the northern portion of Quezon (Infanta, Real)'] }).status).toBe('none')
    expect(under('carmen', { level: 3, areas: ['Cagayan', 'the northern portion of Surigao del Sur (Carmen, Lanuza)', 'Misamis Occidental'] }).status).toBe('none')
    expect(under('tabunok', { level: 3, areas: ['the northern portion of Negros Occidental (City of Talisay, Silay City)'] }).status).toBe('none')
    expect(under('ermita', { level: 3, areas: ['Rizal', 'Bulacan'] }).status).toBe('none')
  })

  test('a big city named on its own matches', () => {
    expect(under('subangdaku', { level: 2, areas: ['Mandaue City'] })).toMatchObject({ status: 'signal', level: 2 })
    expect(under('bagong-silangan', { level: 2, areas: ['Quezon City'] })).toMatchObject({ status: 'signal', level: 2 })
  })

  test('part of a province counts only for the towns PAGASA lists', () => {
    const north = 'the northern and central portions of Cebu (City of Bogo, Danao City, Cebu City, Mandaue City)'
    expect(under('lahug', { level: 2, areas: [north] })).toMatchObject({ status: 'signal', level: 2 })
    // Talisay is not on the list. Send people to PAGASA instead of promising "no signal".
    expect(under('tabunok', { level: 2, areas: [north] }).status).toBe('unverified')
    expect(under('tabunok', { level: 2, areas: [north] }, { level: 1, areas: ['the rest of Cebu'] })).toMatchObject({ status: 'signal', level: 1 })
    expect(under('tabunok', { level: 2, areas: ['the central portion of Cebu (City of Talisay, Minglanilla)'] })).toMatchObject({ status: 'signal', level: 2 })
  })

  test('a higher signal over an unlisted part of the province is never shown as the lower one', () => {
    expect(under('lahug', { level: 3, areas: ['the northern portion of Cebu'] }, { level: 2, areas: ['the rest of Cebu'] }).status).toBe('unverified')
  })
})
