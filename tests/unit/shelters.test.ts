import { describe, expect, test } from 'vitest'
import { BARANGAYS, getBarangay } from '@/lib/places'
import { findShelters, getShelters, nearestWithSpace } from '@/lib/shelters'

const lahug = getBarangay('lahug')

describe('sample shelters', () => {
  test('cover every barangay and are named as samples', () => {
    const list = getShelters('live')
    expect(list.length).toBeGreaterThanOrEqual(12)
    expect(new Set(list.map((s) => s.barangayId))).toEqual(new Set(BARANGAYS.map((b) => b.id)))
    expect(new Set(list.map((s) => s.id)).size).toBe(list.length)
    for (const s of list) expect(s.name).toMatch(/^Sample /)
  })

  test('status always agrees with occupancy', () => {
    for (const mode of ['live', 'demo'] as const) {
      for (const s of getShelters(mode)) {
        const used = s.occupiedFamilies / s.maxFamilies
        expect(used, s.id).toBeLessThanOrEqual(1)
        expect(s.status, s.id).toBe(used >= 1 ? 'full' : used >= 0.8 ? 'nearly_full' : 'open')
      }
    }
    expect(new Set(getShelters('demo').map((s) => s.status)).size).toBe(3)
  })

  test('each is drawn as the kind of building it is', () => {
    const kinds = new Map(getShelters('live').map((s) => [s.name, s.kind]))
    expect(Object.fromEntries(kinds)).toEqual({
      'Sample Elementary School': 'school', 'Sample High School': 'school', 'Sample Covered Court': 'court', 'Sample Barangay Gym': 'court',
      'Sample Barangay Hall': 'hall', 'Sample Evacuation Building': 'hall', 'Sample Community Center': 'hall',
    })
  })

  test('the demo storm fills them up', () => {
    const total = (mode: 'live' | 'demo') => getShelters(mode).reduce((sum, s) => sum + s.occupiedFamilies, 0)
    expect(total('demo')).toBeGreaterThan(total('live'))
  })
})

describe('finding shelters', () => {
  const list = getShelters('demo')
  test('nearest first', () => {
    const found = findShelters(list, lahug, {})
    expect(found).toHaveLength(list.length)
    expect(found[0].barangayId).toBe('lahug')
    expect(found.map((s) => s.km)).toEqual(found.map((s) => s.km).sort((a, b) => a - b))
  })
  test('the nearest with space skips full ones, and there may be none', () => {
    const found = findShelters(list, getBarangay('santolan'), {})
    expect(found[0].status).toBe('full')
    const nearest = nearestWithSpace(found)!
    expect(nearest.status).not.toBe('full')
    expect(nearest.km).toBe(Math.min(...found.filter((s) => s.status !== 'full').map((s) => s.km)))
    expect(nearestWithSpace(findShelters(list, lahug, { status: 'full' }))).toBeUndefined()
  })
  test('filters combine, and every chosen amenity is required', () => {
    const found = findShelters(list, lahug, { city: 'Cebu City' })
    expect(found.length).toBeGreaterThan(0)
    expect(found.every((s) => getBarangay(s.barangayId).city === 'Cebu City')).toBe(true)
    const both = findShelters(list, lahug, { amenities: ['pet_friendly', 'generator'] })
    expect(both.length).toBeGreaterThan(0)
    expect(both.every((s) => s.amenities.includes('pet_friendly') && s.amenities.includes('generator'))).toBe(true)
    expect(findShelters(list, lahug, { status: 'full' }).every((s) => s.status === 'full')).toBe(true)
  })
})
