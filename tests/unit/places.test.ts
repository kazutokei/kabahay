import { expect, test } from 'vitest'
import { BARANGAYS, getBarangay, placeName } from '@/lib/places'

test('nine barangays, all inside the Philippines, with unique ids', () => {
  expect(BARANGAYS).toHaveLength(9)
  expect(new Set(BARANGAYS.map((b) => b.id)).size).toBe(9)
  for (const b of BARANGAYS) {
    expect(b.lat, b.id).toBeGreaterThan(4.5)
    expect(b.lat, b.id).toBeLessThan(21.5)
    expect(b.lng, b.id).toBeGreaterThan(116)
    expect(b.lng, b.id).toBeLessThan(127)
  }
})

test('Cebuano-speaking areas', () => {
  expect(BARANGAYS.filter((b) => b.cebuano).map((b) => b.city)).toEqual(['Cebu City', 'Mandaue City', 'Talisay City', 'Cagayan de Oro'])
})

test('unknown ids fall back to Tumana', () => {
  expect(getBarangay('nope').id).toBe('tumana')
  expect(placeName(getBarangay('lahug'))).toBe('Brgy. Lahug, Cebu City')
})
