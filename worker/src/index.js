/**
 * KaBahay Family Circle — Hardened E2E-Encrypted Relay (Cloudflare Worker + D1)
 *
 * Security & abuse controls:
 * - Zero-knowledge storage: only stores opaque AES-GCM ciphertext (iv.ciphertext).
 * - Per-IP sliding-window rate limits (GET / PUT / DELETE) + 30s per-member write cooldown.
 * - Per-member SHA-256 token auth so members cannot spoof or delete each other's rows.
 * - Strict ID, token, ciphertext, and body-size (2 KB) validation.
 * - Max 15 active members per circle and max 72-hour TTL with scheduled cron purge.
 */

const ID_RE = /^[A-Za-z0-9_-]{16,48}$/
const TOKEN_RE = /^[A-Za-z0-9_-]{16,64}$/
const CIPHER_RE = /^[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22,1800}$/
const MAX_BODY_BYTES = 2048
const MAX_MEMBERS_PER_CIRCLE = 15
const MAX_TTL_HOURS = 72
const MEMBER_COOLDOWN_MS = 30_000

const LIMITS = {
  GET: { max: 30, windowMs: 5 * 60_000 },
  PUT: { max: 10, windowMs: 10 * 60_000 },
  DELETE: { max: 10, windowMs: 10 * 60_000 },
}

function corsHeaders(request, env) {
  const allowed = (env.ALLOWED_ORIGINS || '*').split(',').map((s) => s.trim()).filter(Boolean)
  const origin = request.headers.get('Origin') || ''
  let allowOrigin = '*'
  if (!allowed.includes('*')) {
    allowOrigin = allowed.includes(origin) ? origin : allowed[0] || ''
  }
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Member-Token',
    'Access-Control-Max-Age': '86400',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    ...(allowOrigin !== '*' && { Vary: 'Origin' }),
  }
}

function jsonResponse(body, status, headers) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
  })
}

async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Fixed-window per-IP rate limiter backed by D1 (free-tier compatible). */
async function checkRateLimit(db, ip, method, now) {
  const rule = LIMITS[method]
  if (!rule) return { ok: true, retryAfterSec: 0 }
  const ipHash = (await sha256Hex(ip || 'unknown')).slice(0, 24)
  const key = `${method}:${ipHash}`

  const row = await db.prepare('SELECT count, reset_at FROM rate_limits WHERE bucket_key = ?').bind(key).first()
  if (!row || row.reset_at <= now) {
    await db
      .prepare('INSERT INTO rate_limits (bucket_key, count, reset_at) VALUES (?, 1, ?) ON CONFLICT(bucket_key) DO UPDATE SET count = 1, reset_at = excluded.reset_at')
      .bind(key, now + rule.windowMs)
      .run()
    return { ok: true, retryAfterSec: 0 }
  }

  if (row.count >= rule.max) {
    return { ok: false, retryAfterSec: Math.max(1, Math.ceil((row.reset_at - now) / 1000)) }
  }

  await db.prepare('UPDATE rate_limits SET count = count + 1 WHERE bucket_key = ?').bind(key).run()
  return { ok: true, retryAfterSec: 0 }
}

const REFRESH_CRON = '7,22,37,52 * * * *' // must match wrangler.toml
const PUBLISH_URL = 'https://api.github.com/repos/kazutokei/kabahay/actions/workflows/publish.yml/dispatches'

/** GitHub's own timer proved unreliable, so this worker starts the storm signal update. */
async function startSignalRefresh(token) {
  if (!token) throw new Error('GITHUB_TOKEN is not set')
  const res = await fetch(PUBLISH_URL, {
    method: 'POST',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'User-Agent': 'signal-refresh',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify({ ref: 'master' }),
    signal: AbortSignal.timeout(20_000),
  })
  if (!res.ok) throw new Error(`GitHub refused the signal refresh: ${res.status}`)
}

const worker = {
  async fetch(request, env) {
    const headers = corsHeaders(request, env)
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })

    const url = new URL(request.url)
    const parts = url.pathname.split('/').filter(Boolean)
    // Routes:
    //   GET    /v1/circles/:circleId
    //   PUT    /v1/circles/:circleId/members/:memberId
    //   DELETE /v1/circles/:circleId/members/:memberId
    if (parts[0] !== 'v1' || parts[1] !== 'circles' || !ID_RE.test(parts[2] || '')) {
      return jsonResponse({ error: 'Not found' }, 404, headers)
    }

    const circleId = parts[2]
    const now = Date.now()
    const ip = request.headers.get('CF-Connecting-IP') || ''

    const rl = await checkRateLimit(env.DB, ip, request.method, now)
    if (!rl.ok) {
      return jsonResponse({ error: 'Too many requests' }, 429, { ...headers, 'Retry-After': String(rl.retryAfterSec) })
    }

    // GET /v1/circles/:circleId
    if (request.method === 'GET' && parts.length === 3) {
      const { results } = await env.DB.prepare(
        'SELECT member_id AS memberId, ciphertext, updated_at AS updatedAt, expires_at AS expiresAt FROM circle_members WHERE circle_id = ? AND expires_at > ? ORDER BY updated_at DESC LIMIT ?',
      )
        .bind(circleId, now, MAX_MEMBERS_PER_CIRCLE)
        .all()
      return jsonResponse({ members: results ?? [] }, 200, headers)
    }

    // Member routes require /members/:memberId + X-Member-Token
    if (parts.length !== 5 || parts[3] !== 'members' || !ID_RE.test(parts[4] || '')) {
      return jsonResponse({ error: 'Not found' }, 404, headers)
    }
    const memberId = parts[4]
    const token = request.headers.get('X-Member-Token') || ''
    if (!TOKEN_RE.test(token)) {
      return jsonResponse({ error: 'Missing or invalid member token' }, 401, headers)
    }
    const tokenHash = await sha256Hex(token)

    // DELETE /v1/circles/:circleId/members/:memberId
    if (request.method === 'DELETE') {
      const existing = await env.DB.prepare('SELECT token_hash FROM circle_members WHERE circle_id = ? AND member_id = ?')
        .bind(circleId, memberId)
        .first()
      if (!existing) return jsonResponse({ ok: true }, 200, headers)
      if (existing.token_hash !== tokenHash) return jsonResponse({ error: 'Forbidden' }, 403, headers)
      await env.DB.prepare('DELETE FROM circle_members WHERE circle_id = ? AND member_id = ?').bind(circleId, memberId).run()
      return jsonResponse({ ok: true }, 200, headers)
    }

    // PUT /v1/circles/:circleId/members/:memberId
    if (request.method === 'PUT') {
      const contentLength = Number(request.headers.get('Content-Length') || 0)
      if (contentLength > MAX_BODY_BYTES) return jsonResponse({ error: 'Payload too large' }, 413, headers)

      const raw = await request.text()
      if (raw.length > MAX_BODY_BYTES) return jsonResponse({ error: 'Payload too large' }, 413, headers)

      let body
      try {
        body = JSON.parse(raw)
      } catch {
        return jsonResponse({ error: 'Invalid JSON' }, 400, headers)
      }

      if (typeof body?.ciphertext !== 'string' || !CIPHER_RE.test(body.ciphertext)) {
        return jsonResponse({ error: 'Invalid ciphertext format' }, 400, headers)
      }
      const ttlHours = Math.min(MAX_TTL_HOURS, Math.max(1, Number(body.ttlHours) || 24))
      const expiresAt = now + ttlHours * 3_600_000

      const existing = await env.DB.prepare('SELECT token_hash, updated_at FROM circle_members WHERE circle_id = ? AND member_id = ?')
        .bind(circleId, memberId)
        .first()

      if (existing) {
        if (existing.token_hash !== tokenHash) return jsonResponse({ error: 'Forbidden' }, 403, headers)
        if (now - existing.updated_at < MEMBER_COOLDOWN_MS) {
          const waitSec = Math.max(1, Math.ceil((MEMBER_COOLDOWN_MS - (now - existing.updated_at)) / 1000))
          return jsonResponse({ error: 'Please wait before updating again' }, 429, { ...headers, 'Retry-After': String(waitSec) })
        }
        await env.DB.prepare('UPDATE circle_members SET ciphertext = ?, updated_at = ?, expires_at = ? WHERE circle_id = ? AND member_id = ?')
          .bind(body.ciphertext, now, expiresAt, circleId, memberId)
          .run()
        return jsonResponse({ ok: true }, 200, headers)
      }

      const countRow = await env.DB.prepare('SELECT COUNT(*) AS n FROM circle_members WHERE circle_id = ? AND expires_at > ?')
        .bind(circleId, now)
        .first()
      if ((countRow?.n ?? 0) >= MAX_MEMBERS_PER_CIRCLE) {
        return jsonResponse({ error: 'Circle is full' }, 409, headers)
      }

      await env.DB.prepare(
        'INSERT INTO circle_members (circle_id, member_id, token_hash, ciphertext, updated_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)',
      )
        .bind(circleId, memberId, tokenHash, body.ciphertext, now, expiresAt)
        .run()
      return jsonResponse({ ok: true }, 200, headers)
    }

    return jsonResponse({ error: 'Method not allowed' }, 405, headers)
  },

  async scheduled(event, env) {
    if (event.cron === REFRESH_CRON) return startSignalRefresh(env.GITHUB_TOKEN)

    const now = Date.now()
    await env.DB.prepare('DELETE FROM circle_members WHERE expires_at <= ?').bind(now).run()
    await env.DB.prepare('DELETE FROM rate_limits WHERE reset_at <= ?').bind(now).run()
  },
}

export default worker
