import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import worker from '../../worker/src/index.js'

/** The real relay code on a small database in memory. `limiter` stands in for Cloudflare's own counter. */
function relay(limiter?: (key: string) => Promise<{ success: boolean }>) {
  const db = new DatabaseSync(':memory:')
  db.exec(readFileSync('worker/schema.sql', 'utf8'))
  const prepare = (sql: string) => {
    let args: SQLInputValue[] = []
    const q = {
      bind: (...a: SQLInputValue[]) => ((args = a), q),
      first: async () => db.prepare(sql).get(...args) ?? null,
      run: async () => db.prepare(sql).run(...args),
      all: async () => ({ results: db.prepare(sql).all(...args) }),
    }
    return q
  }
  const binding = limiter && { limit: ({ key }: { key: string }) => limiter(key) }
  const env = { DB: { prepare }, READS: binding, WRITES: binding }
  const send = (method: string, circle: string, member?: string) =>
    worker.fetch(new Request(`https://relay.example/v1/circles/${circle.padEnd(20, 'c')}${member ? `/members/${member.padEnd(20, 'm')}` : ''}`, {
      method,
      headers: { 'CF-Connecting-IP': '203.0.113.7', 'X-Member-Token': (member ?? '').padEnd(20, 't') },
      ...(method === 'PUT' && { body: JSON.stringify({ ciphertext: `${'a'.repeat(16)}.${'b'.repeat(60)}`, ttlHours: 24 }) }),
    }), env)
  return { db, send }
}

test('everyone on one Wi-Fi can send and read, and no address is stored', async () => {
  const { db, send } = relay(async () => ({ success: true }))
  for (let i = 0; i < 30; i++) expect((await send('PUT', `family${i}`, `person${i}`)).status).toBe(200)
  for (let i = 0; i < 60; i++) expect((await send('GET', 'family1')).status).toBe(200)
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((t) => t.name)
  expect(tables).toEqual(['circle_members'])
  expect(JSON.stringify(db.prepare('SELECT * FROM circle_members').all())).not.toContain('203.0.113.7')
})

test('a flood of requests is refused, and the app may read how long to wait', async () => {
  const reply = await relay(async () => ({ success: false })).send('GET', 'family1')
  expect(reply.status).toBe(429)
  expect(reply.headers.get('Retry-After')).toBe('60')
  expect(reply.headers.get('Access-Control-Expose-Headers')).toContain('Retry-After')
})

test('a missing or broken counter never stops an update', async () => {
  expect((await relay().send('PUT', 'family1', 'ana')).status).toBe(200)
  expect((await relay(async () => { throw new Error('down') }).send('PUT', 'family1', 'ana')).status).toBe(200)
})

test('one person still cannot update twice within 30 seconds', async () => {
  const { send } = relay()
  expect((await send('PUT', 'family1', 'ana')).status).toBe(200)
  const again = await send('PUT', 'family1', 'ana')
  expect(again.status).toBe(429)
  expect(Number(again.headers.get('Retry-After'))).toBeLessThanOrEqual(30)
})
