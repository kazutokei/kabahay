import { describe, expect, test } from 'vitest'
import { bisaya } from '@/lib/i18n/bisaya'
import { en } from '@/lib/i18n/en'
import { t, htmlLang } from '@/lib/i18n'
import { taglish } from '@/lib/i18n/taglish'

const slots = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort()

describe('translations', () => {
  test('every language has every line', () => {
    expect(Object.keys(taglish).sort()).toEqual(Object.keys(en).sort())
    expect(Object.keys(bisaya).sort()).toEqual(Object.keys(en).sort())
  })

  test('translations keep the same {slots} as English', () => {
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(slots(taglish[key]), `taglish ${key}`).toEqual(slots(en[key]))
      expect(slots(bisaya[key]), `bisaya ${key}`).toEqual(slots(en[key]))
    }
  })

  test('Bisaya is shown in full, never mixed with English sentences', () => {
    const same = (Object.keys(en) as (keyof typeof en)[]).filter((key) => bisaya[key] === en[key] && en[key].split(' ').length > 3)
    expect(same).toEqual([])
  })

  test('values are filled in', () => {
    expect(t('bisaya', 'nav.safe')).toBe('Luwas ko')
    expect(t('bisaya', 'nav.shelters')).toBe('Silonganan')
    expect(t('bisaya', 'conn.queued', { n: 2 })).toBe('2 naghulat')
    expect(t('bisaya', 'card.safeHome', { name: 'Ana' })).toBe('Luwas si Ana, naa sa balay')
  })

  test('typed values are never treated as templates', () => {
    expect(t('en', 'card.safeHome', { name: '{name} $& $1' })).toBe('{name} $& $1 is safe at home')
  })

  test('page language codes', () => {
    expect(htmlLang).toEqual({ en: 'en', taglish: 'fil', bisaya: 'ceb' })
  })
})
