import { describe, expect, test } from 'vitest'
import { createSettingsStore, DEFAULTS, parseSettings, shouldOfferBisaya } from '@/lib/settings'

const memory = (initial: Record<string, string> = {}) => {
  const data = { ...initial }
  return { data, getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => void (data[k] = v) }
}

describe('saved settings', () => {
  test('fall back to defaults when missing or corrupted', () => {
    for (const raw of [null, '{broken', '[]', 'null', '3']) expect(parseSettings(raw)).toEqual(DEFAULTS)
  })

  test('keep valid fields and drop invalid ones', () => {
    expect(parseSettings('{"lang":"xx","lite":true,"barangayId":"nowhere","extra":1}')).toEqual({ ...DEFAULTS, lite: true })
    expect(parseSettings('{"lang":"bisaya","mode":"demo","barangayId":"lahug"}')).toEqual({
      ...DEFAULTS, lang: 'bisaya', mode: 'demo', town: 'Cebu City, Cebu', barangay: 'Lahug',
    })
  })

  test('a phone that chose one of the first nine barangays keeps it, and its agreement', () => {
    const old = '{"barangayId":"carmen","barangayChosen":true,"lang":"bisaya","agreed":"2026-12-31","tourDone":true}'
    const now = { ...DEFAULTS, town: 'Cagayan de Oro, Misamis Oriental', barangay: 'Carmen', townChosen: true, lang: 'bisaya', agreed: '2026-12-31', tourDone: true }
    expect(parseSettings(old)).toEqual(now)
    expect(parseSettings(JSON.stringify(now))).toEqual(now)
  })

  test('a town that is no longer listed is asked again, never swapped for another', () => {
    const saved = { ...DEFAULTS, town: 'Nowhere, Cebu', townChosen: true, agreed: '2026-12-31' }
    expect(parseSettings(JSON.stringify(saved))).toMatchObject({ townChosen: false, agreed: '' })
  })

  test('an unreadable agreement counts as not agreed', () => {
    expect(parseSettings('{"agreed":true,"tourDone":"yes"}')).toEqual(DEFAULTS)
    expect(DEFAULTS.agreed).toBe('')
  })

  test('survive a reload', () => {
    const storage = memory()
    createSettingsStore(() => storage).update({ lite: true })
    expect(createSettingsStore(() => storage).get().settings.lite).toBe(true)
  })

  test('still change when storage is blocked, and say they will not be saved', () => {
    const store = createSettingsStore(() => { throw new Error('blocked') })
    expect(store.get().settings).toEqual(DEFAULTS)
    store.update({ theme: 'dark' })
    expect(store.get()).toEqual({ settings: { ...DEFAULTS, theme: 'dark' }, canSave: false })
  })

  test('tell listeners about changes', () => {
    const store = createSettingsStore(() => memory())
    let calls = 0
    const stop = store.subscribe(() => calls++)
    store.update({ lang: 'taglish' })
    stop()
    store.update({ lang: 'en' })
    expect(calls).toBe(1)
  })
})

describe('Bisaya offer', () => {
  const lahug = { ...DEFAULTS, townChosen: true, town: 'Cebu City, Cebu' }
  test('appears once, only in Cebuano-speaking areas', () => {
    expect(shouldOfferBisaya(lahug)).toBe(true)
    expect(shouldOfferBisaya({ ...lahug, bisayaOffered: true })).toBe(false)
    expect(shouldOfferBisaya({ ...lahug, lang: 'bisaya' })).toBe(false)
    expect(shouldOfferBisaya({ ...lahug, town: 'Marikina City, Metro Manila' })).toBe(false)
  })
})
