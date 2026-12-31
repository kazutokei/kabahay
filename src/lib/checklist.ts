import { useMemo, useSyncExternalStore } from 'react'
import { markSaveFailed } from './storage-health'

export const BAG = ['water', 'food', 'light', 'firstaid', 'power', 'ids', 'cash', 'whistle', 'clothes', 'hygiene', 'family', 'contacts'] as const
export type BagItem = (typeof BAG)[number]

const KEY = 'kabahay.checklist.v1'
let raw: string | undefined
let saved = true
const listeners = new Set<() => void>()

const read = () => {
  try {
    return localStorage.getItem(KEY) ?? '[]'
  } catch {
    return '[]'
  }
}
const get = () => (raw ??= read())

export function parseChecklist(text: string): BagItem[] {
  try {
    const saved: unknown = JSON.parse(text)
    return Array.isArray(saved) ? BAG.filter((item) => saved.includes(item)) : []
  } catch {
    return []
  }
}

export const getDone = () => parseChecklist(get())

export function toggle(item: BagItem, on: boolean) {
  // Another tab may have changed the list since it was last read here.
  const rest = parseChecklist(saved ? read() : get()).filter((i) => i !== item)
  raw = JSON.stringify(on ? [...rest, item] : rest)
  try {
    localStorage.setItem(KEY, raw)
    saved = true
  } catch {
    saved = false
    markSaveFailed()
  }
  listeners.forEach((fn) => fn())
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return
    raw = undefined
    listeners.forEach((fn) => fn())
  })
}

const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}

export function useChecklist() {
  const text = useSyncExternalStore(subscribe, get, () => '[]')
  return { done: useMemo(() => parseChecklist(text), [text]), toggle }
}
