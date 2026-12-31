import { useSyncExternalStore } from 'react'
import type { SafetyStatus } from './checkin'
import { decryptCirclePayload, encryptCirclePayload, generateCircleKey, randomToken } from './circle-crypto'

export const CIRCLE_API = (process.env.NEXT_PUBLIC_CIRCLE_API ?? 'https://kabahay-circle-relay.chavo-kentjohn.workers.dev').replace(/\/+$/, '')
const STATE_KEY = 'kabahay.circle.v1'
const LOCAL_RELAY_KEY = 'kabahay.circle.relay.v1'
const HOUR = 3_600_000
/** The relay forgets every update after this long. */
export const MAX_HOURS = 72
const TIMEOUT = 15_000

export type IntervalMin = 15 | 30 | 60
export type DurationHours = 24 | 72 | 0 // 0 = until manually stopped (renewed up to 72h TTL per ping)

export interface CircleMemberPayload {
  name: string
  status: SafetyStatus
  place: string
  lat?: number
  lng?: number
  accuracy?: number
  battery?: number
  at: number
  /** When they said this status themselves. Automatic updates change `at`, never this. */
  statusAt?: number
}

export interface CircleMember extends CircleMemberPayload {
  memberId: string
  isMe?: boolean
}

export interface CircleConfig {
  circleId: string
  secretKey: string
  memberId: string
  memberToken: string
  sharing: boolean
  intervalMin: IntervalMin
  durationHours: DurationHours
  shareUntil: number | null // epoch ms, null when durationHours === 0
  lastSentAt: number | null
  /** What this person last chose to tell their circle. Nothing is chosen for them. */
  status: SafetyStatus | null
  statusAt: number | null
  /** Until when the relay may still hold their last update. null when it holds nothing. */
  visibleUntil: number | null
  cachedMembers: CircleMember[]
}

export const INTERVAL_OPTIONS: IntervalMin[] = [15, 30, 60]
export const DURATION_OPTIONS: DurationHours[] = [24, 72, 0]

/** Doubles the sharing interval when battery is below 20% to preserve power during brownouts. */
export function effectiveIntervalMs(intervalMin: IntervalMin, battery?: number): number {
  const base = intervalMin * 60_000
  if (battery !== undefined && battery < 20) return base * 2
  return base
}

export function loadCircle(): CircleConfig | null {
  try {
    const raw = localStorage.getItem(STATE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as CircleConfig
    if (!parsed?.circleId || !parsed?.secretKey || !parsed?.memberId || !parsed?.memberToken) return null
    const old = { ...parsed, status: parsed.status ?? null, statusAt: parsed.statusAt ?? null, visibleUntil: parsed.visibleUntil ?? (parsed.lastSentAt ? parsed.lastSentAt + MAX_HOURS * HOUR : null) }
    // Saved by a version that did not keep the status or its time: ask again instead of guessing.
    return old.sharing && !(old.status && old.statusAt) ? { ...old, sharing: false, shareUntil: null } : old
  } catch {
    return null
  }
}

export function saveCircle(cfg: CircleConfig | null) {
  try {
    if (!cfg) localStorage.removeItem(STATE_KEY)
    else localStorage.setItem(STATE_KEY, JSON.stringify(cfg))
  } catch {
    // Storage may be full or blocked.
  }
}

let current: CircleConfig | null | undefined
const listeners = new Set<() => void>()

function show(next: CircleConfig | null) {
  current = next
  listeners.forEach((fn) => fn())
}
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => e.key === STATE_KEY && show(loadCircle()))

export const getCircle = () => (current === undefined ? (current = loadCircle()) : current)

export function setCircle(next: CircleConfig | null) {
  saveCircle(next)
  show(next)
}

/** Changes one circle. Does nothing if the person has left it since. */
export function patchCircle(circleId: string, patch: Partial<CircleConfig>) {
  const now = getCircle()
  if (now?.circleId === circleId) setCircle({ ...now, ...patch })
}

const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}
export const useCircle = () => useSyncExternalStore(subscribe, getCircle, () => null)

export const createCircleConfig = () => joinCircleConfig(randomToken(18), generateCircleKey())

export function joinCircleConfig(circleId: string, secretKey: string): CircleConfig {
  return {
    circleId,
    secretKey,
    memberId: randomToken(16),
    memberToken: randomToken(24),
    sharing: false,
    intervalMin: 15,
    durationHours: 24,
    shareUntil: null,
    lastSentAt: null,
    status: null,
    statusAt: null,
    visibleUntil: null,
    cachedMembers: [],
  }
}

interface StoredCipherRow {
  memberId: string
  ciphertext: string
  updatedAt: number
  expiresAt: number
}

function readLocalRelay(circleId: string): StoredCipherRow[] {
  try {
    const all = JSON.parse(localStorage.getItem(LOCAL_RELAY_KEY) ?? '{}') as Record<string, StoredCipherRow[]>
    const now = Date.now()
    return (all[circleId] ?? []).filter((r) => r.expiresAt > now)
  } catch {
    return []
  }
}

function writeLocalRelay(circleId: string, rows: StoredCipherRow[]) {
  try {
    const all = JSON.parse(localStorage.getItem(LOCAL_RELAY_KEY) ?? '{}') as Record<string, StoredCipherRow[]>
    all[circleId] = rows
    localStorage.setItem(LOCAL_RELAY_KEY, JSON.stringify(all))
  } catch {
    // Ignore storage errors.
  }
}

/** `unsure` means no answer came back, so the relay may or may not have done it. */
export type RelayResult<T> = { ok: true; data: T } | { ok: false; rateLimited?: boolean; retryAfterSec?: number; unsure?: boolean }

export async function pushMemberPing(
  cfg: CircleConfig,
  payload: CircleMemberPayload,
  ttlHours: number,
): Promise<RelayResult<void>> {
  const ciphertext = await encryptCirclePayload(cfg.secretKey, payload)
  const clampedTtl = Math.min(72, Math.max(1, ttlHours || 72))

  if (!CIRCLE_API) {
    const now = Date.now()
    const rows = readLocalRelay(cfg.circleId).filter((r) => r.memberId !== cfg.memberId)
    rows.push({ memberId: cfg.memberId, ciphertext, updatedAt: now, expiresAt: now + clampedTtl * 3_600_000 })
    writeLocalRelay(cfg.circleId, rows)
    return { ok: true, data: undefined }
  }

  try {
    const res = await fetch(`${CIRCLE_API}/v1/circles/${encodeURIComponent(cfg.circleId)}/members/${encodeURIComponent(cfg.memberId)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-Member-Token': cfg.memberToken,
      },
      body: JSON.stringify({ ciphertext, ttlHours: clampedTtl }),
      signal: AbortSignal.timeout(TIMEOUT),
    })
    if (res.status === 429) {
      const retry = Number(res.headers.get('Retry-After') || 30)
      return { ok: false, rateLimited: true, retryAfterSec: Number.isFinite(retry) ? retry : 30 }
    }
    return res.ok ? { ok: true, data: undefined } : { ok: false }
  } catch {
    return { ok: false, unsure: true }
  }
}

/** True only when the relay confirms this person's update is gone. */
export async function deleteMemberPing(cfg: CircleConfig): Promise<boolean> {
  if (!CIRCLE_API) {
    const rows = readLocalRelay(cfg.circleId).filter((r) => r.memberId !== cfg.memberId)
    writeLocalRelay(cfg.circleId, rows)
    return true
  }
  try {
    const res = await fetch(`${CIRCLE_API}/v1/circles/${encodeURIComponent(cfg.circleId)}/members/${encodeURIComponent(cfg.memberId)}`, {
      method: 'DELETE',
      headers: { 'X-Member-Token': cfg.memberToken },
      signal: AbortSignal.timeout(TIMEOUT),
    })
    return res.ok
  } catch {
    return false
  }
}

export async function fetchCircleMembers(cfg: CircleConfig): Promise<RelayResult<CircleMember[]>> {
  let rows: StoredCipherRow[] = []

  if (!CIRCLE_API) {
    rows = readLocalRelay(cfg.circleId)
  } else {
    try {
      const res = await fetch(`${CIRCLE_API}/v1/circles/${encodeURIComponent(cfg.circleId)}`, { cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT) })
      if (res.status === 429) {
        const retry = Number(res.headers.get('Retry-After') || 30)
        return { ok: false, rateLimited: true, retryAfterSec: Number.isFinite(retry) ? retry : 30 }
      }
      if (!res.ok) return { ok: false }
      const json = (await res.json()) as { members?: StoredCipherRow[] }
      rows = Array.isArray(json.members) ? json.members : []
    } catch {
      return { ok: false }
    }
  }

  const members: CircleMember[] = []
  for (const row of rows) {
    const decoded = await decryptCirclePayload<CircleMemberPayload>(cfg.secretKey, row.ciphertext)
    if (!decoded || typeof decoded.name !== 'string' || typeof decoded.at !== 'number') continue
    members.push({ ...decoded, memberId: row.memberId, isMe: row.memberId === cfg.memberId })
  }
  members.sort((a, b) => b.at - a.at)
  return { ok: true, data: members }
}
