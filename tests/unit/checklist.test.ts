import { afterEach, expect, test, vi } from 'vitest'
import { BAG, parseChecklist } from '@/lib/checklist'

test('twelve items; damaged or unknown saved ticks are ignored', () => {
  expect(BAG).toHaveLength(12)
  expect(parseChecklist('["whistle","gold","water"]')).toEqual(['water', 'whistle'])
  expect(parseChecklist('{oops')).toEqual([])
  expect(parseChecklist('null')).toEqual([])
})

const KEY = 'kabahay.checklist.v1'
const load = async (storage: object) => {
  vi.resetModules()
  vi.stubGlobal('localStorage', storage)
  const list = await import('@/lib/checklist')
  const health = await import('@/lib/storage-health')
  return { ...list, ...health }
}
afterEach(() => vi.unstubAllGlobals())

test('a tick made in another tab is kept', async () => {
  const data: Record<string, string> = {}
  const { toggle, getDone } = await load({ getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => void (data[k] = v) })
  toggle('water', true)
  data[KEY] = '["water","cash"]'
  toggle('whistle', true)
  expect(getDone()).toEqual(['water', 'cash', 'whistle'])
})

test('when storage is full, ticks still show and the app knows they were not saved', async () => {
  const { toggle, getDone, saveFailed } = await load({ getItem: () => null, setItem: () => { throw new Error('full') } })
  expect(saveFailed()).toBe(false)
  toggle('water', true)
  toggle('cash', true)
  expect(getDone()).toEqual(['water', 'cash'])
  expect(saveFailed()).toBe(true)
})
