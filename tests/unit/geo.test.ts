import { expect, test } from 'vitest'
import { distanceKm } from '@/lib/geo'

test('straight-line distances', () => {
  const manila = { lat: 14.5995, lng: 120.9842 }
  const cebu = { lat: 10.3157, lng: 123.8854 }
  expect(distanceKm(manila, manila)).toBe(0)
  expect(distanceKm(manila, cebu)).toBeGreaterThan(565)
  expect(distanceKm(manila, cebu)).toBeLessThan(580)
  expect(distanceKm(cebu, manila)).toBeCloseTo(distanceKm(manila, cebu), 6)
})
