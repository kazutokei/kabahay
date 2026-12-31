import { useSyncExternalStore } from 'react'

let failed = false
const listeners = new Set<() => void>()

/** Call when anything could not be saved, so the app can say so. */
export function markSaveFailed() {
  if (failed) return
  failed = true
  listeners.forEach((fn) => fn())
}
export const saveFailed = () => failed

const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}
export const useSaveFailed = () => useSyncExternalStore(subscribe, saveFailed, () => false)
