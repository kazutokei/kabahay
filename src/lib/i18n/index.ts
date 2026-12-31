import { bisaya } from './bisaya'
import { fill, translate, type Lang, type Params } from './core'
import { en } from './en'
import { taglish } from './taglish'

export type { Lang, Params }
export type Key = keyof typeof en
export type T = (key: Key, params?: Params) => string

export const htmlLang: Record<Lang, 'en' | 'fil' | 'ceb'> = { en: 'en', taglish: 'fil', bisaya: 'ceb' }

export function t(lang: Lang, key: Key, params?: Params): string {
  const text = lang === 'bisaya' ? translate(bisaya[key], en[key]) : lang === 'taglish' ? taglish[key] : en[key]
  return fill(text, params)
}
