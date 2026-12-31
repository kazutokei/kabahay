export type Lang = 'en' | 'taglish' | 'bisaya'
export type Params = Record<string, string | number>

export const fill = (text: string, params: Params = {}) =>
  text.replace(/\{(\w+)\}/g, (slot, key: string) => (key in params ? String(params[key]) : slot))
