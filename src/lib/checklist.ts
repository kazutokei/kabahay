import { useMemo, useSyncExternalStore } from 'react'

export const BAG = ['water', 'food', 'light', 'firstaid', 'power', 'ids', 'cash', 'whistle', 'clothes', 'hygiene', 'family', 'contacts'] as const
export type BagItem = (typeof BAG)[number]

const KEY = 'silong.checklist.v1'
let raw: string | undefined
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

function toggle(item: BagItem, on: boolean) {
  const rest = parseChecklist(get()).filter((i) => i !== item)
  raw = JSON.stringify(on ? [...rest, item] : rest)
  try {
    localStorage.setItem(KEY, raw)
  } catch {
    // Shell already warns that changes will not be saved.
  }
  listeners.forEach((fn) => fn())
}

const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}

export function useChecklist() {
  const text = useSyncExternalStore(subscribe, get, () => '[]')
  return { done: useMemo(() => parseChecklist(text), [text]), toggle }
}
