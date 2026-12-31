import { useEffect, useSyncExternalStore } from 'react'
import { recheck } from './connection'
import { fetchLiveReports, readLiveReportsCache } from './mapakalamidad'
import { simulatedServer } from './report-server'
import { addReport, countQueued, listReports, myVotes, vote, type NewReport, type Report, type Vote } from './reports'
import { retryDelayMs, syncQueue } from './sync'
import { markSaveFailed } from './storage-health'

interface State {
  reports: Report[]
  votes: Map<string, Vote>
  queued: number
  status: 'loading' | 'ready' | 'blocked'
}
type Mode = 'live' | 'demo'

const START: State = { reports: [], votes: new Map(), queued: 0, status: 'loading' }
let state = START
let mode: Mode = 'live'
const listeners = new Set<() => void>()
const set = (next: State) => {
  state = next
  listeners.forEach((fn) => fn())
}

async function refresh() {
  const wanted = mode
  try {
    const [localReports, votes, queued] = [await listReports(wanted, Date.now()), await myVotes(), await countQueued()]
    const liveReports = wanted === 'live' ? readLiveReportsCache() : []
    const reports = [...liveReports, ...localReports].sort((a, b) => b.createdAt - a.createdAt)
    if (wanted === mode) set({ reports, votes, queued, status: 'ready' })
  } catch {
    set({ ...START, status: 'blocked' })
  }
}

let attempt = 0
let timer: ReturnType<typeof setTimeout> | undefined

/** Sends waiting reports. Retries later only while something is waiting and KaBahay is on screen. */
export async function sendQueued(): Promise<void> {
  clearTimeout(timer)
  if (state.queued === 0) return
  if ((await recheck()).reachable) {
    const { failed } = await syncQueue(simulatedServer).catch(() => ({ failed: 1 }))
    await refresh()
    if (failed === 0) attempt = 0
  }
  clearTimeout(timer)
  if (state.queued > 0 && document.visibilityState === 'visible') timer = setTimeout(sendQueued, retryDelayMs(attempt++))
}

export async function saveReport(r: NewReport) {
  await addReport(r, Date.now())
  await refresh()
  void sendQueued()
}

export async function castVote(id: string, v: Vote) {
  await vote(id, v, Date.now()).catch(markSaveFailed)
  await refresh()
}

/** Keeps the queue moving and refreshes live MapaKalamidad.ph reports. Used once, in Shell. */
export function useKeepReports(nextMode: Mode, reachable: boolean, fetchLive = false) {
  useEffect(() => {
    mode = nextMode
    const start = async () => {
      await refresh()
      if (fetchLive && nextMode === 'live' && reachable) {
        const fetched = await fetchLiveReports()
        if (fetched) await refresh()
      }
      attempt = 0
      await sendQueued()
    }
    void start()
    const onVisible = () => document.visibilityState === 'visible' && void start()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      clearTimeout(timer)
    }
  }, [nextMode, reachable, fetchLive])
}

const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}
export const useReports = () => useSyncExternalStore(subscribe, () => state, () => START)
