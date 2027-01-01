import { useSyncExternalStore } from 'react'

/** People to text when there is no data. Kept only on this phone: KaBahay never sends this list anywhere. */
export interface Person {
  name: string
  /** As dialed: +639171234567. */
  phone: string
}

export const PEOPLE_MAX = 10
export const PERSON_NAME_MAX = 60
const KEY = 'kabahay.people.v1'

/** A number that can get a text, or null. Philippine numbers may be typed 0917..., 917..., 63917... or +63917... */
export function cleanPhone(typed: string): string | null {
  const digits = typed.replace(/[^\d+]/g, '').replace(/^00/, '+')
  const local = /^(?:\+?63)?0?(9\d{9})$/.exec(digits)
  if (local) return `+63${local[1]}`
  return /^\+(?!63)[1-9]\d{7,14}$/.test(digits) ? digits : null
}

/** "0917 123 4567", the way people here write it. */
export const showPhone = (phone: string) => phone.replace(/^\+63(\d{3})(\d{3})(\d{4})$/, '0$1 $2 $3')

/** Opens the phone's messaging app. "?&" is read correctly by both Android and iPhone. */
export const smsLink = (phone: string, message: string) => `sms:${phone}?&body=${encodeURIComponent(message)}`

export function parsePeople(raw: string | null): Person[] {
  try {
    const saved: unknown = JSON.parse(raw ?? '[]')
    if (!Array.isArray(saved)) return []
    return addPeople([], saved.filter((p) => typeof p?.name === 'string' && typeof p?.phone === 'string')).people
  } catch {
    return []
  }
}

/** Adds the ones that can be texted, once each. `skipped` counts the rest, and `full` says the list had no room. */
export function addPeople(now: Person[], more: Person[]): { people: Person[]; skipped: number; full: boolean } {
  const people = [...now]
  let skipped = 0
  let full = false
  for (const { name, phone } of more) {
    const number = cleanPhone(phone)
    if (!number) skipped++
    else if (people.some((p) => p.phone === number)) continue
    else if (people.length >= PEOPLE_MAX) full = true
    else people.push({ name: name.trim().slice(0, PERSON_NAME_MAX) || showPhone(number), phone: number })
  }
  return { people, skipped, full }
}

const NONE: Person[] = []
let people: Person[] | undefined
let saved = true
const listeners = new Set<() => void>()
const read = () => {
  try {
    return parsePeople(localStorage.getItem(KEY))
  } catch {
    saved = false
    return NONE
  }
}
const get = () => (people ??= read())
const tell = () => listeners.forEach((fn) => fn())

export function setPeople(next: Person[]) {
  people = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
    saved = true
  } catch {
    saved = false
  }
  tell()
}

if (typeof window !== 'undefined') {
  // Another tab changed the list, or erased everything (key is null).
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY && e.key !== null) return
    people = undefined
    tell()
  })
}
const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}
export const usePeople = () => useSyncExternalStore(subscribe, get, () => NONE)
export const usePeopleSaved = () => useSyncExternalStore(subscribe, () => saved, () => true)

interface ContactsManager {
  select(what: ('name' | 'tel')[], options: { multiple: boolean }): Promise<{ name?: string[]; tel?: string[] }[]>
}
const contacts = () => (navigator as Navigator & { contacts?: ContactsManager }).contacts
/** Only some Android browsers can do this. Everywhere else, numbers are typed. */
export const useCanPick = () => useSyncExternalStore(() => () => {}, () => !!contacts()?.select, () => false)

/** The phone shows its own list and gives back only the people chosen there. */
export async function pickContacts(): Promise<Person[]> {
  const chosen = await contacts()!.select(['name', 'tel'], { multiple: true })
  return chosen.map(({ name, tel = [] }) => ({ name: name?.[0] ?? '', phone: tel.find(cleanPhone) ?? '' }))
}
