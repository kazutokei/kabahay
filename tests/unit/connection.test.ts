import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { checkConnection } from '@/lib/connection'

const reply = (afterMs: number, ok = true) =>
  vi.fn((_url: RequestInfo | URL, init?: RequestInit) =>
    new Promise<Response>((resolve, reject) => {
      setTimeout(() => resolve({ ok } as Response), afterMs)
      init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
    }))

describe('checkConnection', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  const run = async (options: Parameters<typeof checkConnection>[0]) => {
    const result = checkConnection({ onLine: true, ...options })
    await vi.advanceTimersByTimeAsync(10_000)
    return result
  }

  test('does not even ask when the browser says offline', async () => {
    const fetchFn = reply(1)
    expect(await run({ fetchFn, onLine: false })).toEqual({ status: 'offline', reachable: false })
    expect(fetchFn).not.toHaveBeenCalled()
  })
  test('quick reply is online', async () => {
    expect(await run({ fetchFn: reply(200) })).toEqual({ status: 'online', reachable: true })
  })
  test('slow reply is weak but usable', async () => {
    expect(await run({ fetchFn: reply(4000) })).toEqual({ status: 'weak', reachable: true })
  })
  test('no reply in time is weak and not usable, even though the browser says online', async () => {
    expect(await run({ fetchFn: reply(9000) })).toEqual({ status: 'weak', reachable: false })
  })
  test('network errors and error pages are offline', async () => {
    expect(await run({ fetchFn: vi.fn().mockRejectedValue(new TypeError('failed')) })).toEqual({ status: 'offline', reachable: false })
    expect(await run({ fetchFn: reply(10, false) })).toEqual({ status: 'offline', reachable: false })
  })
})
