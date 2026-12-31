import { expect, test } from 'vitest'
import { ageParts, manilaDateTime, manilaTime } from '@/lib/time'

const MIN = 60_000
const now = Date.UTC(2026, 11, 31, 6, 15) // 2:15 PM in Manila

test('ages', () => {
  expect(ageParts(now - 20_000, now)).toEqual({ unit: 'now', n: 0 })
  expect(ageParts(now - 8 * MIN, now)).toEqual({ unit: 'min', n: 8 })
  expect(ageParts(now - 59 * MIN, now)).toEqual({ unit: 'min', n: 59 })
  expect(ageParts(now - 60 * MIN, now)).toEqual({ unit: 'hour', n: 1 })
  expect(ageParts(now - 25 * 60 * MIN, now)).toEqual({ unit: 'day', n: 1 })
})

test('a time in the future is never called recent, apart from small clock differences', () => {
  expect(ageParts(now + 4 * MIN, now)).toEqual({ unit: 'now', n: 0 })
  expect(ageParts(now + 5 * 60 * MIN, now)).toEqual({ unit: 'ahead', n: 0 })
})

test('times are Philippine time on any phone', () => {
  expect(manilaTime(now)).toBe('2:15 PM')
  expect(manilaDateTime(now)).toBe('Dec 31, 2026, 2:15 PM')
})
