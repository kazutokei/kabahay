/**
 * End-to-end encryption for Family Circle using Web Crypto AES-GCM-256.
 * The secret key lives only in the invite link hash (#circle=...&key=...),
 * so the relay server never sees names, locations, or safety statuses.
 */

const ID_RE = /^[A-Za-z0-9_-]{16,48}$/
const KEY_RE = /^[A-Za-z0-9_-]{40,48}$/

function bytesToB64Url(bytes: Uint8Array): string {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function b64UrlToBytes(input: string): Uint8Array | null {
  if (!input || !/^[A-Za-z0-9_-]+$/.test(input)) return null
  const pad = input.length % 4
  if (pad === 1) return null
  const b64 = input.replace(/-/g, '+').replace(/_/g, '/') + (pad ? '='.repeat(4 - pad) : '')
  try {
    const bin = atob(b64)
    const out = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
    return out
  } catch {
    return null
  }
}

export function randomToken(byteLength = 18): string {
  const bytes = new Uint8Array(byteLength)
  crypto.getRandomValues(bytes)
  return bytesToB64Url(bytes)
}

export function generateCircleKey(): string {
  return randomToken(32)
}

async function importAesKey(keyB64: string): Promise<CryptoKey | null> {
  const raw = b64UrlToBytes(keyB64)
  if (!raw || raw.length !== 32) return null
  const buf = new ArrayBuffer(raw.byteLength)
  new Uint8Array(buf).set(raw)
  return crypto.subtle.importKey('raw', buf, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt'])
}

export async function encryptCirclePayload(keyB64: string, data: unknown): Promise<string> {
  const key = await importAesKey(keyB64)
  if (!key) throw new Error('Invalid circle key')
  const iv = new Uint8Array(12)
  crypto.getRandomValues(iv)
  const plain = new TextEncoder().encode(JSON.stringify(data))
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain))
  return `${bytesToB64Url(iv)}.${bytesToB64Url(cipher)}`
}

export async function decryptCirclePayload<T>(keyB64: string, blob: string): Promise<T | null> {
  const parts = blob.split('.')
  if (parts.length !== 2) return null
  const iv = b64UrlToBytes(parts[0])
  const cipher = b64UrlToBytes(parts[1])
  if (!iv || iv.length !== 12 || !cipher || cipher.length < 16) return null
  const key = await importAesKey(keyB64)
  if (!key) return null
  try {
    const ivBuf = new ArrayBuffer(iv.byteLength)
    new Uint8Array(ivBuf).set(iv)
    const cBuf = new ArrayBuffer(cipher.byteLength)
    new Uint8Array(cBuf).set(cipher)
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ivBuf }, key, cBuf)
    return JSON.parse(new TextDecoder().decode(plain)) as T
  } catch {
    return null
  }
}

export function formatInviteCode(circleId: string, secretKey: string): string {
  return `${circleId}:${secretKey}`
}

export function formatInviteLink(origin: string, circleId: string, secretKey: string): string {
  return `${origin}/safe/#circle=${circleId}&key=${secretKey}`
}

export interface CircleInvite {
  circleId: string
  secretKey: string
}

/** Parses either an invite URL (#circle=...&key=...) or a direct code (circleId:secretKey). */
export function parseCircleInvite(raw: string): CircleInvite | null {
  const trimmed = raw.trim()
  if (!trimmed) return null

  const hashIdx = trimmed.indexOf('#')
  const fragment = hashIdx >= 0 ? trimmed.slice(hashIdx + 1) : trimmed

  if (fragment.includes('circle=') && fragment.includes('key=')) {
    const params = new URLSearchParams(fragment)
    const circleId = params.get('circle') ?? ''
    const secretKey = params.get('key') ?? ''
    if (ID_RE.test(circleId) && KEY_RE.test(secretKey)) return { circleId, secretKey }
    return null
  }

  const colonIdx = trimmed.indexOf(':')
  if (colonIdx > 0) {
    const circleId = trimmed.slice(0, colonIdx).trim()
    const secretKey = trimmed.slice(colonIdx + 1).trim()
    if (ID_RE.test(circleId) && KEY_RE.test(secretKey)) return { circleId, secretKey }
  }
  return null
}
