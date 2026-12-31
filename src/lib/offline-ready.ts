import { useSyncExternalStore } from 'react'
import { BASE, isApp } from './native'

let ready = false

// Until the person does something here, switching to a new version loses nothing. An invite link counts as something.
let untouched = typeof window !== 'undefined' && !window.location.hash
if (untouched) {
  const touch = () => (untouched = false)
  for (const event of ['pointerdown', 'keydown', 'input']) window.addEventListener(event, touch, { once: true, capture: true })
}

/** Without this, a phone that never closes its tabs would keep an old version for days. */
function switchVersion(registration: ServiceWorkerRegistration) {
  // The first visit has nothing to replace.
  if (!navigator.serviceWorker.controller) return
  const offer = () => {
    if (!untouched || !registration.waiting) return
    navigator.serviceWorker.addEventListener('controllerchange', () => untouched && window.location.reload(), { once: true })
    registration.waiting.postMessage('take-over')
  }
  offer()
  registration.addEventListener('updatefound', () => registration.installing?.addEventListener('statechange', offer))
}

/** Registers the service worker and reports when KaBahay can open offline. The app already holds every file. */
function subscribe(fn: () => void) {
  if (isApp()) return () => {}
  if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return () => {}
  let live = true
  navigator.serviceWorker.register(`${BASE}/sw.js`).then(switchVersion, () => {})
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
