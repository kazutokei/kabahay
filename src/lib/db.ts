import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Report, Vote } from './reports'
import type { Forecast } from './weather'

export interface SilongSchema extends DBSchema {
  forecasts: { key: string; value: Forecast }
  reports: { key: string; value: Report }
  votes: { key: string; value: { id: string; vote: Vote } }
  /** The simulated server's own records. */
  server: { key: string; value: Report }
}
export type SilongDb = IDBPDatabase<SilongSchema>

let opening: Promise<SilongDb> | undefined

export function openDb(): Promise<SilongDb> {
  opening ??= openDB<SilongSchema>('silong', 1, {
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
