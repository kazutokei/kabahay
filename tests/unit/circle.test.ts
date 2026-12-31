import { describe, expect, test } from 'vitest'
import { effectiveIntervalMs } from '@/lib/circle'
import { decryptCirclePayload, encryptCirclePayload, formatInviteCode, formatInviteLink, generateCircleKey, parseCircleInvite, randomToken } from '@/lib/circle-crypto'

describe('My Circle E2E crypto', () => {
  test('round-trips AES-GCM-256 payload and rejects tampered data or wrong key', async () => {
    const key = generateCircleKey()
    const wrongKey = generateCircleKey()
    const payload = { name: 'Ana', status: 'safe_home', place: 'Brgy. Tumana', lat: 14.6604, lng: 121.1008, battery: 64, at: 1700000000000 }

    const blob = await encryptCirclePayload(key, payload)
    expect(blob).not.toContain('Ana')
    expect(blob).not.toContain('Tumana')
    expect(await decryptCirclePayload(key, blob)).toEqual(payload)
    expect(await decryptCirclePayload(wrongKey, blob)).toBeNull()
    expect(await decryptCirclePayload(key, blob.slice(0, -4) + 'AAAA')).toBeNull()
  })

  test('parses invite URLs and direct codes, and rejects malformed invites', () => {
    const circleId = randomToken(18)
    const key = generateCircleKey()
    const url = formatInviteLink('https://your-site.example', circleId, key)
    const code = formatInviteCode(circleId, key)

    expect(parseCircleInvite(url)).toEqual({ circleId, secretKey: key })
    expect(parseCircleInvite(code)).toEqual({ circleId, secretKey: key })
    expect(parseCircleInvite('not-an-invite')).toBeNull()
    expect(parseCircleInvite('short:bad')).toBeNull()
  })

  test('doubles interval below 20% battery to save power', () => {
    expect(effectiveIntervalMs(15, 65)).toBe(15 * 60_000)
    expect(effectiveIntervalMs(15, 20)).toBe(15 * 60_000)
    expect(effectiveIntervalMs(15, 19)).toBe(30 * 60_000)
    expect(effectiveIntervalMs(30, 10)).toBe(60 * 60_000)
  })
})
