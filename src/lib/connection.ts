import { useSyncExternalStore } from 'react'
import { BASE, isApp } from './native'
import { whileOpen } from './while-open'

export type ConnStatus = 'online' | 'weak' | 'offline'
export interface Conn {
  status: ConnStatus
  /** A real request got through, so sending is worth trying. */
  reachable: boolean
}

const OFFLINE: Conn = { status: 'offline', reachable: false }

/** The app's own files always answer, so the app asks the weather service instead. Always Manila, never the person's place. */
const APP_CHECK = 'https://api.open-meteo.com/v1/forecast?latitude=14.6&longitude=121&current=weather_code'

interface Options {
  fetchFn?: typeof fetch
  onLine?: boolean
  timeoutMs?: number
  slowMs?: number
}

/** Phones often say "online" when nothing gets through, so ask for one tiny file. */
export async function checkConnection({ fetchFn = fetch, onLine = navigator.onLine, timeoutMs = 6000, slowMs = 2500 }: Options = {}): Promise<Conn> {
  if (!onLine) return OFFLINE
  const started = Date.now()
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), timeoutMs)
  try {
    const reply = await fetchFn(isApp() ? APP_CHECK : `${BASE}/ping.txt`, { cache: 'no-store', signal: abort.signal })
    if (!reply.ok) return OFFLINE
    return { status: Date.now() - started > slowMs ? 'weak' : 'online', reachable: true }
  } catch {
    return abort.signal.aborted ? { status: 'weak', reachable: false } : OFFLINE
  } finally {
    clearTimeout(timer)
  }
}

const START: Conn = { status: 'online', reachable: false }
let current = START
let latest = 0
const listeners = new Set<() => void>()

export async function recheck(): Promise<Conn> {
  const id = ++latest
  const conn = await checkConnection()
  // A newer check may have finished first.
  if (id === latest && (conn.status !== current.status || conn.reachable !== current.reachable)) {
    current = conn
    listeners.forEach((fn) => fn())
  }
  return conn
}

/** A weak signal can come back without the phone saying so. */
const RETRY_MS = 60_000
let stop = () => {}

function subscribe(fn: () => void) {
  if (listeners.size === 0) {
    window.addEventListener('online', recheck)
    window.addEventListener('offline', recheck)
    const unwatch = whileOpen(() => void recheck())
    const retry = setInterval(() => !current.reachable && document.visibilityState === 'visible' && void recheck(), RETRY_MS)
    stop = () => {
      unwatch()
      clearInterval(retry)
    }
    void recheck()
  }
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
    if (listeners.size > 0) return
    window.removeEventListener('online', recheck)
    window.removeEventListener('offline', recheck)
    stop()
  }
}

export const useConnection = (): Conn => useSyncExternalStore(subscribe, () => current, () => START)
