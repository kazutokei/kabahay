import { describe, expect, test } from 'vitest'
import { bisaya } from '@/lib/i18n/bisaya'
import { en } from '@/lib/i18n/en'
import { t, htmlLang } from '@/lib/i18n'
import { translate } from '@/lib/i18n/core'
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
      expect(slots(bisaya[key].text), `bisaya ${key}`).toEqual(slots(en[key]))
    }
  })

  test('unreviewed Bisaya falls back to English', () => {
    expect(translate({ text: 'X', reviewed: false }, 'Safe')).toBe('Safe')
    expect(translate({ text: 'Luwas', reviewed: true }, 'Safe')).toBe('Luwas')
  })

  test('approved Bisaya is shown, with values filled in', () => {
    expect(t('bisaya', 'nav.safe')).toBe('Luwas ko')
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
