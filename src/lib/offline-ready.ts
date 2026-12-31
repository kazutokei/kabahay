import { useSyncExternalStore } from 'react'
import { isApp } from './native'

let ready = false

/** Registers the service worker and reports when Silong can open offline. The app already holds every file. */
function subscribe(fn: () => void) {
  if (isApp()) return () => {}
  if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return () => {}
  let live = true
  navigator.serviceWorker.register('/sw.js').catch(() => {})
  // .ready can resolve while the worker is still activating.
  void navigator.serviceWorker.ready.then(({ active }) => {
    const check = () => {
      if (!live || active?.state !== 'activated') return
      ready = true
      fn()
    }
    active?.addEventListener('statechange', check)
    check()
  })
  return () => void (live = false)
}

export const useOfflineReady = () => useSyncExternalStore(subscribe, () => ready || isApp(), () => false)
