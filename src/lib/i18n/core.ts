export type Lang = 'en' | 'taglish' | 'bisaya'
export type Reviewed = { text: string; reviewed: boolean }
export type Params = Record<string, string | number>

/** A Bisaya line a fluent speaker has approved. */
export const ok = (text: string): Reviewed => ({ text, reviewed: true })
/** A Bisaya line still waiting for review. The app shows English instead. */
export const draft = (text: string): Reviewed => ({ text, reviewed: false })

export const translate = (line: Reviewed, english: string) => (line.reviewed ? line.text : english)

export const fill = (text: string, params: Params = {}) =>
  text.replace(/\{(\w+)\}/g, (slot, key: string) => (key in params ? String(params[key]) : slot))
