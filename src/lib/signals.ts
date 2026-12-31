import { useEffect, useSyncExternalStore } from 'react'
import type { Barangay } from './places'

export const PAGASA_URL = 'https://www.pagasa.dost.gov.ph/tropical-cyclone/severe-weather-bulletin'
export const SIGNALS_URL = process.env.NEXT_PUBLIC_SIGNALS_URL || 'https://kazutokei.github.io/kabahay/signals.json'
const STORAGE_KEY = 'kabahay.signals.v1'
const MAX_AGE_MS = 6 * 3_600_000 // 6 hours: PAGASA updates roughly every 3 hours during a storm.

export interface SignalAreaGroup {
  level: 1 | 2 | 3 | 4 | 5
  areas: string[]
}

export interface SignalBulletin {
  cyclone: string
  bulletinNumber: string
  issuedAt: string
  sourceUrl: string
  signals: SignalAreaGroup[]
}

export interface SignalsFeed {
  ok: boolean
  checkedAt: string
  sourceUrl: string
  bulletins: SignalBulletin[]
  error?: string
}

export type BarangaySignal =
  | {
      status: 'signal'
      level: 1 | 2 | 3 | 4 | 5
      cyclone: string
      bulletinNumber: string
      issuedAt: number
      sourceUrl: string
    }
  | {
      status: 'none'
      checkedAt: number
      sourceUrl: string
    }
  | {
      status: 'unverified'
      sourceUrl: string
    }

const REGION_ALIASES: Record<string, string[]> = {
  'Metro Manila': ['metro manila', 'ncr', 'national capital region'],
  'Central Visayas': ['cebu', 'metro cebu'],
  'Northern Mindanao': ['misamis oriental', 'cagayan de oro'],
}

function areaTermsFor(b: Barangay): string[] {
  const cityBase = b.city.replace(/\s+city$/i, '').trim().toLowerCase()
  const terms = [b.name.toLowerCase(), b.city.toLowerCase(), cityBase, ...(REGION_ALIASES[b.region] ?? [])]
  return [...new Set(terms.filter(Boolean))]
}

function areaMatches(areaText: string, terms: string[]): boolean {
  const norm = areaText.toLowerCase()
  return terms.some((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return new RegExp(`\\b${escaped}\\b`, 'i').test(norm)
  })
}

/**
 * Matches a parsed PAGASA signals feed to a barangay.
 * Safety rule: returns 'unverified' if the feed is missing, failed, or older than 6 hours.
 */
export function matchSignalForBarangay(feed: SignalsFeed | null, barangay: Barangay, now: number): BarangaySignal {
  const fallbackUrl = feed?.sourceUrl || PAGASA_URL
  if (!feed || !feed.ok) return { status: 'unverified', sourceUrl: fallbackUrl }

  const checkedAt = Date.parse(feed.checkedAt)
  if (!Number.isFinite(checkedAt) || now - checkedAt > MAX_AGE_MS || checkedAt - now > 3_600_000) {
    return { status: 'unverified', sourceUrl: fallbackUrl }
  }

  const terms = areaTermsFor(barangay)
  let best: Extract<BarangaySignal, { status: 'signal' }> | null = null

  for (const b of feed.bulletins) {
    for (const s of b.signals) {
      if (s.level < 1 || s.level > 5) continue
      if (s.areas.some((area) => areaMatches(area, terms))) {
        if (!best || s.level > best.level) {
          const issuedAt = Date.parse(b.issuedAt)
          best = {
            status: 'signal',
            level: s.level,
            cyclone: b.cyclone,
            bulletinNumber: b.bulletinNumber,
            issuedAt: Number.isFinite(issuedAt) ? issuedAt : checkedAt,
            sourceUrl: b.sourceUrl || fallbackUrl,
          }
        }
      }
    }
  }

  if (best) return best
  return { status: 'none', checkedAt, sourceUrl: fallbackUrl }
}

function readCache(): SignalsFeed | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as SignalsFeed
    return typeof parsed?.ok === 'boolean' && Array.isArray(parsed.bulletins) ? parsed : null
  } catch {
    return null
  }
}

function writeCache(feed: SignalsFeed) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(feed))
  } catch {
    // Ignore storage quota errors.
  }
}

let current: SignalsFeed | null = null
let hydrated = false
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((fn) => fn())

function getSnapshot(): SignalsFeed | null {
  if (!hydrated && typeof window !== 'undefined') {
    hydrated = true
    current = readCache()
  }
  return current
}

export async function refreshSignals(): Promise<void> {
  try {
    const res = await fetch(SIGNALS_URL, { cache: 'no-store' })
    if (!res.ok) return
    const data = (await res.json()) as SignalsFeed
    if (typeof data?.ok !== 'boolean' || !Array.isArray(data.bulletins)) return
    current = data
    hydrated = true
    writeCache(data)
    notify()
  } catch {
    // Keep cached feed (if fresh) or fall back to unverified.
  }
}

export function useKeepSignals(enabled: boolean, reachable: boolean) {
  useEffect(() => {
    if (!enabled || !reachable) return
    void refreshSignals()
    const onVisible = () => document.visibilityState === 'visible' && void refreshSignals()
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [enabled, reachable])
}

const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}

export const useSignals = () => useSyncExternalStore(subscribe, getSnapshot, () => null)
