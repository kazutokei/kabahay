import type { Report } from './reports'

type Row = [town: string, category: Report['category'], depth: Report['floodDepth'], location: string, summary: string, minutesAgo: number, still: number, subsided: number]

/** The person's own town, so the simulator always has something near them. */
const HERE = ''

/** Made up, and shown only in the Storm Simulator. */
const DEMO: Row[] = [
  [HERE, 'flood', 'chest', 'Riverside, lowest street', 'Water still rising fast. People are on second floors.', 6, 14, 0],
  [HERE, 'flood', 'waist', 'Main road by the covered court', 'Only rescue boats are getting through.', 12, 9, 0],
  ['Pasig City, Metro Manila', 'power', undefined, 'Several streets', 'Power was shut off for safety.', 25, 11, 0],
  ['Quezon City, Metro Manila', 'flood', 'tire', 'Creekside homes', 'Evacuation is ongoing.', 18, 8, 0],
  ['Manila, Metro Manila', 'road', undefined, 'Bayside road', 'Closed because of high waves.', 34, 5, 0],
  ['Cebu City, Cebu', 'flood', 'knee', 'Creek crossing', 'Strong current. Do not cross.', 9, 7, 0],
  ['Cebu City, Cebu', 'road', undefined, 'Uphill road', 'Fallen tree and wires. Road closed.', 21, 6, 0],
  ['Mandaue City, Cebu', 'flood', 'waist', 'Highway service road', 'Stranded cars. Use another route.', 15, 10, 0],
  ['Talisay City, Cebu', 'power', undefined, 'Near the public market', 'Post is down. Stay away from the wires.', 28, 4, 0],
  ['Cagayan de Oro, Misamis Oriental', 'water', undefined, 'Riverside streets', 'Tap water is brown.', 47, 3, 0],
  ['Mandaue City, Cebu', 'flood', 'gutter', 'Corner by the market', 'Water has drained.', 880, 0, 3],
]

export const demoReports = (now: number, here: string): Report[] =>
  DEMO.map(([town, category, floodDepth, location, summary, minutesAgo, still, subsided], i) => ({
    id: `demo-${i + 1}`,
    barangayId: town || here,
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
