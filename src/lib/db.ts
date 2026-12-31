import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Report, Vote } from './reports'
import type { Forecast } from './weather'

export interface KaBahaySchema extends DBSchema {
  forecasts: { key: string; value: Forecast }
  reports: { key: string; value: Report }
  votes: { key: string; value: { id: string; vote: Vote } }
  /** The simulated server's own records. */
  server: { key: string; value: Report }
}
export type KaBahayDb = IDBPDatabase<KaBahaySchema>

let opening: Promise<KaBahayDb> | undefined

export function openDb(): Promise<KaBahayDb> {
  opening ??= openDB<KaBahaySchema>('kabahay', 1, {
    upgrade(db) {
      db.createObjectStore('forecasts', { keyPath: 'barangayId' })
      db.createObjectStore('reports', { keyPath: 'id' })
      db.createObjectStore('votes', { keyPath: 'id' })
      db.createObjectStore('server', { keyPath: 'id' })
    },
    terminated: () => (opening = undefined),
  }).catch((error) => {
    opening = undefined // allow another try
    throw error
  })
  return opening
}
