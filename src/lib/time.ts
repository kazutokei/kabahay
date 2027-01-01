import type { CardKey } from './i18n/card'
import type { Params } from './i18n/core'

export interface Age {
  unit: 'ahead' | 'now' | 'min' | 'hour' | 'day'
  n: number
}

/** Phone clocks rarely agree exactly. Further ahead than this, one of them is wrong. */
export const CLOCK_SLACK = 5 * 60_000

export function ageParts(then: number, now: number): Age {
  const minutes = Math.floor((now - then) / 60_000)
  if (then - now > CLOCK_SLACK) return { unit: 'ahead', n: 0 }
  if (minutes < 1) return { unit: 'now', n: 0 }
  if (minutes < 60) return { unit: 'min', n: minutes }
  const hours = Math.floor(minutes / 60)
  return hours < 24 ? { unit: 'hour', n: hours } : { unit: 'day', n: Math.floor(hours / 24) }
}

/** "8 min ago", using whichever translate function the caller has. */
export function ageText(t: (key: CardKey, params?: Params) => string, then: number, now: number): string {
  const { unit, n } = ageParts(then, now)
  return t(`age.${unit}`, { n })
}

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', ...options })
  // Newer browsers put a narrow no-break space before PM, which some SMS apps garble.
  return (ms: number) => formatter.format(ms).replace(/\u202f/g, ' ')
}

export const manilaTime = format({ hour: 'numeric', minute: '2-digit' })
/** "4 PM", for forecasts that only change on the hour. */
export const manilaHourName = format({ hour: 'numeric' })
export const manilaDate = format({ dateStyle: 'medium' })
export const manilaDateTime = format({ dateStyle: 'medium', timeStyle: 'short' })

const manilaHour = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', hour: 'numeric', hourCycle: 'h23' })
/** 6 PM to 6 AM in the Philippines. */
export function isNight(ms: number): boolean {
  const hour = Number(manilaHour.format(ms))
  return hour < 6 || hour >= 18
}
