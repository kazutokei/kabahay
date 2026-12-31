import { afterEach, describe, expect, test, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import worker from '../../worker/src/index.js'

const PURGE = '0 */6 * * *'
const REFRESH = '7,22,37,52 * * * *'

function setup(status = 204) {
  const run = vi.fn(async () => ({}))
  const prepare = vi.fn((sql: string) => ({ bind: () => ({ run }), sql }))
  const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => new Response(status === 204 ? null : 'secret detail', { status }))
  vi.stubGlobal('fetch', fetchMock)
  return { env: { DB: { prepare }, GITHUB_TOKEN: 'test-token' }, prepare, fetchMock }
}

afterEach(() => vi.unstubAllGlobals())

describe('worker timers', () => {
  test('both timers in wrangler.toml are the ones the code expects', () => {
    const line = readFileSync('worker/wrangler.toml', 'utf8').match(/^crons = (.+)$/m)?.[1]
    expect(JSON.parse(line ?? '[]')).toEqual([PURGE, REFRESH])
  })

  test('the refresh timer starts the publish workflow and leaves the database alone', async () => {
    const { env, prepare, fetchMock } = setup()
    await worker.scheduled({ cron: REFRESH }, env)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://api.github.com/repos/kazutokei/kabahay/actions/workflows/publish.yml/dispatches')
    expect(init.method).toBe('POST')
    expect(init.body).toBe('{"ref":"master"}')
    const headers = new Headers(init.headers)
    expect(headers.get('Authorization')).toBe('Bearer test-token')
    expect(headers.get('User-Agent')).toBeTruthy()
    expect(prepare).not.toHaveBeenCalled()
  })

  test('the purge timer only cleans the database', async () => {
    const { env, prepare, fetchMock } = setup()
    await worker.scheduled({ cron: PURGE }, env)
    expect(prepare).toHaveBeenCalledTimes(2)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  test('a refusal or a missing key is a visible failure', async () => {
    const { env, fetchMock } = setup(401)
    await expect(worker.scheduled({ cron: REFRESH }, env)).rejects.toThrow('401')
    fetchMock.mockClear()
    await expect(worker.scheduled({ cron: REFRESH }, { ...env, GITHUB_TOKEN: undefined })).rejects.toThrow('GITHUB_TOKEN')
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
