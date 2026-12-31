import type { Report } from './reports'

type Row = [barangayId: string, category: Report['category'], depth: Report['floodDepth'], location: string, summary: string, minutesAgo: number, still: number, subsided: number]

/** Made up, and shown only in the Storm Simulator. */
const DEMO: Row[] = [
  ['tumana', 'flood', 'chest', 'Riverside, lowest street', 'Water still rising fast. People are on second floors.', 6, 14, 0],
  ['malanday', 'flood', 'waist', 'Main road by the covered court', 'Only rescue boats are getting through.', 12, 9, 0],
  ['santolan', 'power', undefined, 'Whole barangay', 'Power was shut off for safety.', 25, 11, 0],
  ['bagong-silangan', 'flood', 'tire', 'Creekside homes', 'Evacuation is ongoing.', 18, 8, 0],
  ['ermita', 'road', undefined, 'Bayside road', 'Closed because of high waves.', 34, 5, 0],
  ['lahug', 'flood', 'knee', 'Creek crossing', 'Strong current. Do not cross.', 9, 7, 0],
  ['lahug', 'road', undefined, 'Uphill road', 'Fallen tree and wires. Road closed.', 21, 6, 0],
  ['subangdaku', 'flood', 'waist', 'Highway service road', 'Stranded cars. Use another route.', 15, 10, 0],
  ['tabunok', 'power', undefined, 'Near the public market', 'Post is down. Stay away from the wires.', 28, 4, 0],
  ['carmen', 'water', undefined, 'Riverside streets', 'Tap water is brown.', 47, 3, 0],
  ['subangdaku', 'flood', 'gutter', 'Corner by the market', 'Water has drained.', 880, 0, 3],
]

export const demoReports = (now: number): Report[] =>
  DEMO.map(([barangayId, category, floodDepth, location, summary, minutesAgo, still, subsided], i) => ({
    id: `demo-${i + 1}`,
    barangayId,
    category,
    ...(floodDepth && { floodDepth }),
    location,
    summary,
    still,
    subsided,
    createdAt: now - minutesAgo * 60_000,
    origin: 'demo',
    sync: 'synced',
  }))
