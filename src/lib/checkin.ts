import { CHECKIN_LIMITS, type CheckIn } from './checkin-codec'
import { t, type Key } from './i18n'
import { manilaTime } from './time'

export { CHECKIN_LIMITS, SAFETY_STATUSES, decodeCheckIn, encodeCheckIn, type CheckIn, type SafetyStatus } from './checkin-codec'

export type CheckInErrors = Partial<Record<keyof CheckIn, Key>>

export function validateCheckIn(c: CheckIn): CheckInErrors {
  const errors: CheckInErrors = {}
  for (const field of ['name', 'place'] as const) {
    const len = c[field].trim().length
    if (!len) errors[field] = 'error.required'
    else if (len > CHECKIN_LIMITS[field]) errors[field] = 'error.long'
  }
  if (c.battery !== undefined && (!Number.isInteger(c.battery) || c.battery < 0 || c.battery > 100)) {
    errors.battery = 'error.battery'
  }
  if (c.note && c.note.length > CHECKIN_LIMITS.note) {
    errors.note = 'error.long'
  }
  return errors
}

export function checkInMessage(c: CheckIn): string {
  const parts: string[] = []
  if (c.battery !== undefined) parts.push(t(c.lang, 'msg.battery', { n: c.battery }))
  parts.push(manilaTime(c.at))
  const base = t(c.lang, `msg.${c.status}`, {
    name: c.name.trim(),
    place: c.place.trim(),
    details: parts.join(', '),
  })
  const withNote = c.note?.trim() ? `${base} ${c.note}` : base
  if (typeof c.lat === 'number' && typeof c.lng === 'number') {
    const lat = Math.round(c.lat * 1e5) / 1e5
    const lng = Math.round(c.lng * 1e5) / 1e5
    return `${withNote} https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`
  }
  return withNote
}
