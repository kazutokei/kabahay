import { openDb } from './db'
import type { ReportServer } from './report-server'

export interface SyncResult {
  sent: number
  failed: number
}

async function sendAll(server: ReportServer): Promise<SyncResult> {
  const db = await openDb()
  const queued = (await db.getAll('reports')).filter((r) => r.sync === 'queued')
  const result = { sent: 0, failed: 0 }
  for (const report of queued.sort((a, b) => a.createdAt - b.createdAt)) {
    try {
      const { id } = await server.deliver(report)
      if (id !== report.id) throw new Error('Not confirmed')
      // Read again: it may have been voted on while it was being sent.
      const tx = db.transaction('reports', 'readwrite')
      const latest = await tx.store.get(report.id)
      if (latest) await tx.store.put({ ...latest, sync: 'synced' })
      await tx.done
      result.sent++
    } catch {
      result.failed++
    }
  }
  return result
}

/** Sends everything waiting. Only one tab sends at a time where the browser supports locks. */
export async function syncQueue(server: ReportServer): Promise<SyncResult> {
  const locks = typeof navigator === 'undefined' ? undefined : navigator.locks
  return locks ? locks.request('kabahay-sync', () => sendAll(server)) : sendAll(server)
}

const DELAYS = [5_000, 15_000, 60_000, 300_000]
export const retryDelayMs = (attempt: number) => DELAYS[Math.min(attempt, DELAYS.length - 1)]
