import type { Lang } from './i18n/core'

export const SAFETY_STATUSES = ['safe_home', 'safe_elsewhere', 'evacuation_center', 'need_assistance'] as const
export type SafetyStatus = (typeof SAFETY_STATUSES)[number]

export interface CheckIn {
  name: string
  place: string
  status: SafetyStatus
  battery?: number
  note?: string
  lat?: number
  lng?: number
  lang: Lang
  at: number
}

export const CHECKIN_LIMITS = { name: 60, place: 80, note: 120 } as const

const LANGS: readonly Lang[] = ['en', 'taglish', 'bisaya']
const VERSION = '1.'

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(encoded: string): string | null {
  if (!encoded || !/^[A-Za-z0-9_-]+$/.test(encoded)) return null
  const pad = encoded.length % 4
  if (pad === 1) return null
  const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/') + (pad ? '='.repeat(4 - pad) : '')
  try {
    const bin = atob(base64)
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return null
  }
}

export function encodeCheckIn(c: CheckIn): string {
  const hasPin = typeof c.lat === 'number' && typeof c.lng === 'number' && Number.isFinite(c.lat) && Number.isFinite(c.lng)
  const payload: unknown[] = [c.name, c.place, c.status, c.at, c.lang, c.battery ?? null, c.note ?? '']
  if (hasPin) payload.push([Math.round(c.lat! * 1e5) / 1e5, Math.round(c.lng! * 1e5) / 1e5])
  return VERSION + toBase64Url(JSON.stringify(payload))
}

export function decodeCheckIn(hash: string): CheckIn | null {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash
  if (!raw.startsWith(VERSION)) return null
  const json = fromBase64Url(raw.slice(VERSION.length))
  if (!json) return null
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    return null
  }
  if (!Array.isArray(parsed) || (parsed.length !== 7 && parsed.length !== 8)) return null
  const [name, place, status, at, lang, battery, note, pin] = parsed
  if (typeof name !== 'string' || !name.trim() || name.length > CHECKIN_LIMITS.name) return null
  if (typeof place !== 'string' || !place.trim() || place.length > CHECKIN_LIMITS.place) return null
  if (typeof status !== 'string' || !(SAFETY_STATUSES as readonly string[]).includes(status)) return null
  if (typeof at !== 'number' || at <= 0 || !(at <= 8.64e15)) return null
  if (typeof lang !== 'string' || !(LANGS as readonly string[]).includes(lang)) return null
  if (battery !== null && (typeof battery !== 'number' || !Number.isInteger(battery) || battery < 0 || battery > 100)) return null
  if (typeof note !== 'string' || note.length > CHECKIN_LIMITS.note) return null
  let coords: { lat: number; lng: number } | undefined
  if (parsed.length === 8) {
    if (
      !Array.isArray(pin) ||
      pin.length !== 2 ||
      typeof pin[0] !== 'number' ||
      typeof pin[1] !== 'number' ||
      !Number.isFinite(pin[0]) ||
      !Number.isFinite(pin[1]) ||
      pin[0] < -90 ||
      pin[0] > 90 ||
      pin[1] < -180 ||
      pin[1] > 180
    ) {
      return null
    }
    coords = { lat: pin[0], lng: pin[1] }
  }
  return {
    name,
    place,
    status: status as SafetyStatus,
    ...(battery !== null && { battery }),
    ...(note && { note }),
    ...coords,
    lang: lang as Lang,
    at,
  }
}
