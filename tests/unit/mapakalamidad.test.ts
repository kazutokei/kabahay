import { describe, expect, test } from 'vitest'
import { cmToFloodDepth, parseMapaKalamidad } from '@/lib/mapakalamidad'

describe('MapaKalamidad parser', () => {
  test('maps centimeter flood depths to KaBahay MMDA levels', () => {
    expect(cmToFloodDepth(15)).toBe('gutter')
    expect(cmToFloodDepth(25)).toBe('half_knee')
    expect(cmToFloodDepth(35)).toBe('half_tire')
    expect(cmToFloodDepth(50)).toBe('knee')
    expect(cmToFloodDepth(75)).toBe('tire')
    expect(cmToFloodDepth(95)).toBe('waist')
    expect(cmToFloodDepth(130)).toBe('chest')
  })

  test('converts valid GeoJSON features into live reports matched to nearest barangay', () => {
    const reports = parseMapaKalamidad({
      statusCode: 200,
      result: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [121.101, 14.661] },
            properties: {
              pkey: '9001',
              created_at: '2026-12-31T07:30:00.000Z',
              disaster_type: 'flood',
              title: 'Tumana Bridge',
              text: 'Water rising near the bridge',
              report_data: { flood_depth: 50 },
            },
          },
          {
            // Far outside any KaBahay barangay (> 2 km away)
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [125.6, 7.1] },
            properties: {
              pkey: '9002',
              created_at: '2026-12-31T07:30:00.000Z',
              disaster_type: 'flood',
              title: 'Davao',
              text: 'Far away',
              report_data: { flood_depth: 30 },
            },
          },
        ],
      },
    })

    expect(reports).toHaveLength(1)
    expect(reports[0]).toMatchObject({
      id: 'mk-9001',
      barangayId: 'tumana',
      category: 'flood',
      floodDepth: 'knee',
      location: 'Tumana Bridge',
      summary: 'Water rising near the bridge',
      origin: 'live',
      sync: 'synced',
    })
  })
  const at = (lng: number, lat: number, report_data: { flood_depth?: number } | null) => parseMapaKalamidad({
    result: { features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: [lng, lat] }, properties: { pkey: 1, created_at: '2026-12-31T07:30:00.000Z', disaster_type: 'flood', report_data } }] },
  })
  test('a flood with no depth is shown without one, never with a guess', () => {
    const [report] = at(121.101, 14.661, null)
    expect(report.category).toBe('flood')
    expect(report.floodDepth).toBeUndefined()
  })
  test('a flood in another barangay is not reported as being in this one', () => {
    expect(at(121.06, 14.68, { flood_depth: 50 })).toEqual([])
  })
})
