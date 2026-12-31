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

/** Shows the saved forecast at once, then asks for a new one if it is over 15 minutes old. */
export async function refreshForecast(b: Barangay, force = false) {
  const id = ++latest
  const isLatest = () => id === latest
  set({ barangayId: b.id, forecast: state.barangayId === b.id ? state.forecast : null, loading: true })
  const saved = await savedForecast(b.id)
  if (!isLatest()) return
  const age = saved ? Date.now() - saved.fetchedAt : Infinity
  if (saved && !force && age >= 0 && age < FRESH_FOR) return set({ barangayId: b.id, forecast: saved, loading: false })
  if (saved) set({ barangayId: b.id, forecast: saved, loading: true })
  const { forecast } = await loadForecast(b, Date.now())
  if (isLatest()) set({ barangayId: b.id, forecast, loading: false })
}

/** Keeps the forecast current for the whole app. Used once, in Shell. */
export function useKeepForecast(b: Barangay, live: boolean, reachable: boolean) {
  useEffect(() => {
    if (live) void refreshForecast(b)
  }, [b, live, reachable])
}

const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}
export const useForecast = () => useSyncExternalStore(subscribe, () => state, () => START)
