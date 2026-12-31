import { describe, expect, it } from 'vitest'
import { checkInMessage, decodeCheckIn, encodeCheckIn, validateCheckIn, type CheckIn } from '@/lib/checkin'

const AT = Date.UTC(2026, 11, 31, 6, 15) // Dec 31, 2026, 2:15 PM Manila

describe('check-in encoding and decoding', () => {
  it('round-trips unicode, ñ and emoji', () => {
    const c: CheckIn = {
      name: 'Niña',
      place: 'Brgy. Lahug, Cebu City',
      status: 'safe_home',
      battery: 42,
      note: 'Walay kuryente 🙏',
      lang: 'bisaya',
      at: AT,
    }
    expect(decodeCheckIn('#' + encodeCheckIn(c))).toEqual(c)
  })

  it('round-trips without optional battery and note', () => {
    const c: CheckIn = { name: 'Ana', place: 'Brgy. Tumana, Marikina City', status: 'evacuation_center', lang: 'en', at: AT }
    expect(decodeCheckIn(encodeCheckIn(c))).toEqual(c)
  })

  it('rejects broken, truncated, or wrong-version hashes without throwing', () => {
    const valid = encodeCheckIn({ name: 'Kent', place: 'Brgy. Lahug, Cebu City', status: 'safe_home', lang: 'en', at: AT })
    for (const bad of ['', '#', '#2.abc', '#1.%%%', '#' + valid.slice(0, -5), '#1.e30']) {
      expect(decodeCheckIn(bad)).toBeNull()
    }
  })

  it('rejects out-of-range values inside a well-formed payload', () => {
    const pack = (arr: unknown[]) => '1.' + Buffer.from(JSON.stringify(arr), 'utf8').toString('base64url')
    expect(decodeCheckIn(pack(['Kent', 'Lahug', 'safe_home', AT, 'en', 101, '']))).toBeNull()
    expect(decodeCheckIn(pack(['Kent', 'Lahug', 'safe_home', AT, 'en', -1, '']))).toBeNull()
    expect(decodeCheckIn(pack(['Kent', 'Lahug', 'unknown', AT, 'en', null, '']))).toBeNull()
    expect(decodeCheckIn(pack(['a'.repeat(61), 'Lahug', 'safe_home', AT, 'en', null, '']))).toBeNull()
    expect(decodeCheckIn(pack(['Kent', 'Lahug', 'safe_home', AT, 'en', null, 'x'.repeat(121)]))).toBeNull()
  })
})

describe('check-in messages and validation', () => {
  it('formats the approved Bisaya message verbatim', () => {
    const sample: CheckIn = {
      name: 'Kent',
      place: 'Brgy. Lahug, Cebu City',
      status: 'safe_home',
      battery: 42,
      note: 'Walay kuryente, naay tubig.',
      lang: 'bisaya',
      at: AT,
    }
    expect(checkInMessage(sample)).toBe(
      '[KABAHAY] Si Kent LUWAS, naa sa balay sa Brgy. Lahug, Cebu City (Batt: 42%, 2:15 PM). Walay kuryente, naay tubig.',
    )
  })

  it('omits Batt when battery is not given and leaves note unchanged', () => {
    const msg = checkInMessage({
      name: 'Mia',
      place: 'Brgy. Ermita, Manila',
      status: 'need_assistance',
      note: '2nd floor!!',
      lang: 'en',
      at: AT,
    })
    expect(msg).not.toContain('Batt')
    expect(msg).toBe('[KABAHAY] Mia NEEDS HELP in Brgy. Ermita, Manila (2:15 PM). 2nd floor!!')
  })

  it('round-trips optional GPS pin and rejects invalid coordinates', () => {
    const c: CheckIn = {
      name: 'Ana',
      place: 'Brgy. Tumana, Marikina City',
      status: 'safe_home',
      lat: 14.66041,
      lng: 121.10082,
      lang: 'en',
      at: AT,
    }
    expect(decodeCheckIn('#' + encodeCheckIn(c))).toEqual(c)
    expect(checkInMessage(c)).toContain('https://www.openstreetmap.org/?mlat=14.66041&mlon=121.10082')

    const pack = (arr: unknown[]) => '1.' + Buffer.from(JSON.stringify(arr), 'utf8').toString('base64url')
    expect(decodeCheckIn(pack(['Ana', 'Tumana', 'safe_home', AT, 'en', null, '', [95, 121]]))).toBeNull()
    expect(decodeCheckIn(pack(['Ana', 'Tumana', 'safe_home', AT, 'en', null, '', [14, 200]]))).toBeNull()
  })

  it('validates required fields and battery bounds', () => {
    expect(validateCheckIn({ name: ' ', place: '', status: 'safe_home', battery: 120, note: 'x'.repeat(121), lang: 'en', at: AT })).toEqual({
      name: 'error.required',
      place: 'error.required',
      battery: 'error.battery',
      note: 'error.long',
    })
  })
})

it('safe somewhere else says so in the message and survives the link', () => {
  const c: CheckIn = { name: 'Ana', place: 'Ateneo dorm', status: 'safe_elsewhere', lang: 'en', at: AT }
  expect(checkInMessage(c)).toContain('Ana is SAFE AWAY FROM HOME, at Ateneo dorm')
  expect(decodeCheckIn(encodeCheckIn(c))).toEqual(c)
})
