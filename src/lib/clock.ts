import { useSyncExternalStore } from 'react'

let now = 0
let timer: ReturnType<typeof setInterval> | undefined
const listeners = new Set<() => void>()

function tick() {
  now = Date.now()
  listeners.forEach((fn) => fn())
}

function subscribe(fn: () => void) {
  if (listeners.size === 0) {
    now = Date.now()
    timer = setInterval(tick, 30_000)
    document.addEventListener('visibilitychange', tick)
  }
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
    if (listeners.size > 0) return
    clearInterval(timer)
    document.removeEventListener('visibilitychange', tick)
  }
}

/** Current time, updated twice a minute. 0 until the page is running in a browser. */
export const useNow = () => useSyncExternalStore(subscribe, () => now || (now = Date.now()), () => 0)
