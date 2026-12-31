import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { openDb } from '@/lib/db'
import { addReport, countQueued, FLOOD, freshness, likelySubsided, listReports, validateReport, vote, type NewReport, type Report } from '@/lib/reports'
import { simulatedServer, type ReportServer } from '@/lib/report-server'
import { retryDelayMs, syncQueue } from '@/lib/sync'

const HOUR = 3_600_000
const now = Date.UTC(2026, 11, 31, 6, 15)
const flood: NewReport = { barangayId: 'Cebu City, Cebu', category: 'flood', floodDepth: 'knee', location: 'Gorordo Ave', summary: 'Water rising' }
const mine = async () => (await listReports('live', now)).filter((r) => r.origin === 'mine')

beforeEach(async () => {
  const db = await openDb()
  await Promise.all((['reports', 'votes', 'server'] as const).map((s) => db.clear(s)))
})

test('flood scale matches MMDA’s seven levels', () => {
  expect(FLOOD).toEqual({
    gutter: { inches: 8, access: 'all' },
    half_knee: { inches: 10, access: 'all' },
    half_tire: { inches: 13, access: 'no_light' },
    knee: { inches: 19, access: 'no_light' },
    tire: { inches: 26, access: 'none' },
    waist: { inches: 37, access: 'none' },
    chest: { inches: 45, access: 'none' },
  })
})

describe('checking a report', () => {
  test('accepts a complete one', () => expect(validateReport(flood)).toEqual({}))
  test('needs real text within the limits', () => {
    expect(validateReport({ ...flood, category: 'power', location: '  ', summary: '' })).toEqual({ location: 'error.required', summary: 'error.required' })
    expect(validateReport({ ...flood, location: 'x'.repeat(80), summary: 'x'.repeat(200) })).toEqual({})
    expect(validateReport({ ...flood, location: 'x'.repeat(81), summary: 'x'.repeat(201) })).toEqual({ location: 'error.long', summary: 'error.long' })
  })
  test('a flood needs no note, because the depth already says it', () => {
    expect(validateReport({ ...flood, summary: '' })).toEqual({})
  })
  test('needs a depth only for floods', () => {
    expect(validateReport({ ...flood, floodDepth: undefined })).toEqual({ floodDepth: 'error.depth' })
    expect(validateReport({ ...flood, category: 'power', floodDepth: undefined })).toEqual({})
  })
})

describe('saving', () => {
  test('is queued first, trimmed, and drops a depth that does not apply', async () => {
    const r = await addReport({ ...flood, category: 'power', location: ' Gorordo Ave ' }, now)
    expect(r).toMatchObject({ sync: 'queued', origin: 'mine', location: 'Gorordo Ave', createdAt: now, still: 0, subsided: 0 })
    expect(r.floodDepth).toBeUndefined()
    expect(await mine()).toEqual([r])
    expect(await countQueued()).toBe(1)
  })
  test('refuses an invalid report', async () => {
    await expect(addReport({ ...flood, location: '' }, now)).rejects.toThrow()
    expect(await mine()).toEqual([])
  })
  test('starts empty: nothing is made up outside the simulator', async () => {
    expect(await listReports('live', now)).toEqual([])
  })
  test('samples saved by an older version are removed with their votes, and what the person wrote stays', async () => {
    const own = await addReport(flood, now)
    const db = await openDb()
    await db.put('reports', { ...own, id: 'sample-1', sync: 'synced', origin: 'sample' } as unknown as Report)
    await db.put('votes', { id: 'sample-1', vote: 'still' })
    await db.put('votes', { id: own.id, vote: 'still' })
    expect(await listReports('live', now)).toEqual([own])
    expect(await db.getAllKeys('reports')).toEqual([own.id])
    expect(await db.getAllKeys('votes')).toEqual([own.id])
  })
  test('demo reports appear only in the simulator and are never stored', async () => {
    const demo = (await listReports('demo', now)).filter((r) => r.origin === 'demo')
    expect(demo.length).toBeGreaterThan(0)
    expect((await listReports('live', now)).some((r) => r.origin === 'demo')).toBe(false)
    await vote(demo[0].id, 'still', now)
    expect((await (await openDb()).getAll('reports')).some((r) => r.origin === 'demo')).toBe(false)
  })
})

describe('sending', () => {
  const records = async () => (await openDb()).getAll('server')

  test('a delivered report leaves the queue', async () => {
    await addReport(flood, now)
    expect(await syncQueue(simulatedServer)).toEqual({ sent: 1, failed: 0 })
    expect((await mine())[0].sync).toBe('synced')
    expect(await countQueued()).toBe(0)
    expect(await records()).toHaveLength(1)
  })
  test('a failed delivery stays queued', async () => {
    await addReport(flood, now)
    expect(await syncQueue({ deliver: vi.fn().mockRejectedValue(new Error('no signal')) })).toEqual({ sent: 0, failed: 1 })
    expect((await mine())[0].sync).toBe('queued')
  })
  test('a wrong confirmation does not count as delivered', async () => {
    await addReport(flood, now)
    expect(await syncQueue({ deliver: async () => ({ id: 'someone-else' }) })).toEqual({ sent: 0, failed: 1 })
    expect(await countQueued()).toBe(1)
  })
  test('delivered but the reply was lost: the retry makes no duplicate', async () => {
    await addReport(flood, now)
    const lossy: ReportServer = { deliver: async (r) => { await simulatedServer.deliver(r); throw new Error('reply lost') } }
    await syncQueue(lossy)
    expect(await countQueued()).toBe(1)
    await syncQueue(simulatedServer)
    expect(await records()).toHaveLength(1)
    expect(await mine()).toHaveLength(1)
  })
  test('two tabs in a browser without locks still make no duplicates', async () => {
    await addReport(flood, now)
    await addReport(flood, now)
    await Promise.all([syncQueue(simulatedServer), syncQueue(simulatedServer)])
    expect(await records()).toHaveLength(2)
    expect(await countQueued()).toBe(0)
  })
  test('with locks, a second tab waits and sends nothing twice', async () => {
    let last: Promise<unknown> = Promise.resolve()
    const locks = { request: (_name: string, work: () => Promise<unknown>) => (last = last.then(work)) }
    vi.stubGlobal('navigator', { locks })
    await addReport(flood, now)
    await addReport(flood, now)
    const results = await Promise.all([syncQueue(simulatedServer), syncQueue(simulatedServer)])
    vi.unstubAllGlobals()
    expect(results.map((r) => r.sent)).toEqual([2, 0])
  })
  test('a vote made while sending is not lost', async () => {
    const r = await addReport(flood, now)
    await syncQueue({ deliver: async (x) => { await vote(r.id, 'still', now + 1); return { id: x.id } } })
    expect((await mine())[0]).toMatchObject({ sync: 'synced', still: 1 })
  })
  test('waits longer after each failure', () => {
    expect([0, 1, 2, 3, 9].map(retryDelayMs)).toEqual([5_000, 15_000, 60_000, 300_000, 300_000])
  })
})

describe('votes', () => {
  test('one per device: changing it moves the count', async () => {
    const r = await addReport(flood, now)
    expect(await vote(r.id, 'still', now)).toMatchObject({ still: 1, subsided: 0 })
    expect(await vote(r.id, 'still', now)).toMatchObject({ still: 1, subsided: 0 })
    expect(await vote(r.id, 'subsided', now)).toMatchObject({ still: 0, subsided: 1 })
  })
  test('demo votes work the same way', async () => {
    const demo = (await listReports('demo', now)).filter((r) => r.origin === 'demo').at(-1)!
    const before = demo.still
    await vote(demo.id, 'still', now)
    const after = (await listReports('demo', now)).find((r) => r.id === demo.id)!
    expect(after.still).toBe(before + 1)
  })
  test('likely subsided needs at least two, and more than "still"', () => {
    const r = (still: number, subsided: number) => likelySubsided({ still, subsided } as Report)
    expect([r(0, 1), r(1, 2), r(2, 2), r(0, 2)]).toEqual([false, true, false, true])
  })
})

test('reports fade at 3 hours and move to Older at 12, unless still happening', () => {
  const r = { createdAt: now } as Report
  expect(freshness(r, now + 3 * HOUR - 1)).toBe('fresh')
  expect(freshness(r, now + 3 * HOUR)).toBe('faded')
  expect(freshness(r, now + 12 * HOUR)).toBe('older')
  expect(freshness({ ...r, lastStillAt: now + 11 * HOUR }, now + 12 * HOUR)).toBe('fresh')
})
