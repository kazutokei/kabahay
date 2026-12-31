import { useEffect, useSyncExternalStore } from 'react'
import type { Barangay } from './places'
import { loadForecast, savedForecast, type Forecast } from './weather'

const FRESH_FOR = 15 * 60_000

interface State {
  barangayId: string
  forecast: Forecast | null
  loading: boolean
}

const START: State = { barangayId: '', forecast: null, loading: true }
let state = START
let latest = 0
const listeners = new Set<() => void>()
const set = (next: State) => {
  state = next
  listeners.forEach((fn) => fn())
}

const newest = (a: Forecast | null | undefined, b: Forecast | null | undefined) => (a && b ? (a.fetchedAt >= b.fetchedAt ? a : b) : (a ?? b ?? null))

/** Shows the saved forecast at once, then asks for a new one if it is over 15 minutes old. */
export async function refreshForecast(b: Barangay, force = false) {
  const id = ++latest
  const isLatest = () => id === latest
  // What is on screen may be newer than the saved copy if storage is full or blocked.
  const shown = state.barangayId === b.id ? state.forecast : null
  set({ barangayId: b.id, forecast: shown, loading: true })
  const saved = newest(shown, await savedForecast(b.id))
  if (!isLatest()) return
  const age = saved ? Date.now() - saved.fetchedAt : Infinity
  if (saved && !force && age >= 0 && age < FRESH_FOR) return set({ barangayId: b.id, forecast: saved, loading: false })
  if (saved) set({ barangayId: b.id, forecast: saved, loading: true })
  const { forecast, source } = await loadForecast(b, Date.now())
  if (isLatest()) set({ barangayId: b.id, forecast: source === 'fresh' ? forecast : newest(saved, forecast), loading: false })
}

/** Keeps the forecast current for the whole app. Used once, in Shell. */
export function useKeepForecast(b: Barangay, live: boolean, reachable: boolean) {
  useEffect(() => {
    if (!live) return
    void refreshForecast(b)
    const onVisible = () => document.visibilityState === 'visible' && void refreshForecast(b)
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [b, live, reachable])
}

const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}
export const currentForecast = () => state.forecast
export const useForecast = () => useSyncExternalStore(subscribe, () => state, () => START)
