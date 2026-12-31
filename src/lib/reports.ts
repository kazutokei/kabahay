import { openDb } from './db'
import type { Key } from './i18n'
import { getTown } from './places'
import { demoReports } from './report-samples'
import { currentSettings } from './settings'

export const CATEGORIES = ['flood', 'power', 'water', 'road'] as const
export type Category = (typeof CATEGORIES)[number]
export const DEPTHS = ['gutter', 'half_knee', 'half_tire', 'knee', 'tire', 'waist', 'chest'] as const
export type FloodDepth = (typeof DEPTHS)[number]
export type Vote = 'still' | 'subsided'

/** MMDA flood gauge: inches, and which vehicles can pass. */
export const FLOOD: Record<FloodDepth, { inches: number; access: 'all' | 'no_light' | 'none' }> = {
  gutter: { inches: 8, access: 'all' },
  half_knee: { inches: 10, access: 'all' },
  half_tire: { inches: 13, access: 'no_light' },
  knee: { inches: 19, access: 'no_light' },
  tire: { inches: 26, access: 'none' },
  waist: { inches: 37, access: 'none' },
  chest: { inches: 45, access: 'none' },
}

export interface Report {
  id: string
  /** The town's id. The name is older than towns, and is on people's phones. */
  barangayId: string
  category: Category
  floodDepth?: FloodDepth
  location: string
  summary: string
  still: number
  subsided: number
  createdAt: number
  lastStillAt?: number
  origin: 'demo' | 'mine' | 'live'
  sync: 'queued' | 'synced'
}
export type NewReport = Pick<Report, 'barangayId' | 'category' | 'floodDepth' | 'location' | 'summary'>
export type ReportErrors = Partial<Record<keyof NewReport, Key>>

export const LIMITS = { location: 80, summary: 200 }
const HOUR = 3_600_000

export function validateReport(r: NewReport): ReportErrors {
  const errors: ReportErrors = {}
  for (const field of ['location', 'summary'] as const) {
    const length = r[field].trim().length
    // A flood's depth already says what is happening.
    const optional = field === 'summary' && r.category === 'flood'
    if (!length && !optional) errors[field] = 'error.required'
    else if (length > LIMITS[field]) errors[field] = 'error.long'
  }
  if (r.category === 'flood' && !r.floodDepth) errors.floodDepth = 'error.depth'
  return errors
}

/** Resolves only once the report is really on the device. */
export async function addReport(r: NewReport, now: number): Promise<Report> {
  if (Object.keys(validateReport(r)).length) throw new Error('Invalid report')
  const report: Report = {
    id: crypto.randomUUID(),
    barangayId: r.barangayId,
    category: r.category,
    ...(r.category === 'flood' && { floodDepth: r.floodDepth }),
    location: r.location.trim(),
    summary: r.summary.trim(),
    still: 0,
    subsided: 0,
    createdAt: now,
    origin: 'mine',
    sync: 'queued',
  }
  await (await openDb()).add('reports', report)
  return report
}

// The simulator's reports and votes live only in memory, so they never mix with saved ones.
let demo: Report[] | undefined
let demoTown = ''
const demoVotes = new Map<string, Vote>()

export async function listReports(mode: 'live' | 'demo', now: number): Promise<Report[]> {
  const db = await openDb()
  // Older versions saved made-up samples on the phone. They must not pass for real reports.
  if (await db.get('reports', 'sample-1')) {
    const tx = db.transaction(['reports', 'votes'], 'readwrite')
    const samples = IDBKeyRange.bound('sample-', 'sample-\uffff')
    await Promise.all([tx.objectStore('reports').delete(samples), tx.objectStore('votes').delete(samples), tx.done])
  }
  // Reports saved before towns carry one of the first nine barangays.
  const saved = (await db.getAll('reports')).map((r) => ({ ...r, barangayId: getTown(r.barangayId).id }))
  if (mode === 'demo') {
    const { town } = currentSettings()
    if (town !== demoTown) demoVotes.clear()
    if (!demo || town !== demoTown) demo = demoReports(now, town)
    demoTown = town
  }
  return [...saved, ...(mode === 'demo' ? demo! : [])].sort((a, b) => b.createdAt - a.createdAt)
}

export const countQueued = async () => (await (await openDb()).getAll('reports')).filter((r) => r.sync === 'queued').length

function applyVote(r: Report, previous: Vote | undefined, next: Vote, now: number): Report {
  if (previous === next) return r
  const changed = { ...r, [next]: r[next] + 1 }
  if (previous) changed[previous] -= 1
  if (next === 'still') changed.lastStillAt = now
  return changed
}

export async function vote(id: string, next: Vote, now: number): Promise<Report> {
  const demoReport = demo?.find((r) => r.id === id)
  if (demoReport) {
    const changed = applyVote(demoReport, demoVotes.get(id), next, now)
    demoVotes.set(id, next)
    demo = demo!.map((r) => (r.id === id ? changed : r))
    return changed
  }
  const tx = (await openDb()).transaction(['reports', 'votes'], 'readwrite')
  const reports = tx.objectStore('reports')
  const votes = tx.objectStore('votes')
  const report = await reports.get(id)
  if (!report) throw new Error('Report not found')
  const changed = applyVote(report, (await votes.get(id))?.vote, next, now)
  await Promise.all([reports.put(changed), votes.put({ id, vote: next }), tx.done])
  return changed
}

export async function myVotes(): Promise<Map<string, Vote>> {
  const saved = await (await openDb()).getAll('votes')
  return new Map([...saved.map((v) => [v.id, v.vote] as const), ...demoVotes])
}

export function freshness(r: Report, now: number): 'fresh' | 'faded' | 'older' {
  const age = now - Math.max(r.createdAt, r.lastStillAt ?? 0)
  if (age >= 12 * HOUR) return 'older'
  return age >= 3 * HOUR ? 'faded' : 'fresh'
}

export const likelySubsided = (r: Report) => r.subsided >= 2 && r.subsided > r.still
