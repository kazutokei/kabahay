import type { Report } from './reports'

type Row = [barangayId: string, category: Report['category'], depth: Report['floodDepth'], location: string, summary: string, minutesAgo: number, still: number, subsided: number]

const SAMPLES: Row[] = [
  ['tumana', 'flood', 'half_tire', 'Near the bridge approach', 'Water is slowly going down.', 40, 3, 1],
  ['tumana', 'power', undefined, 'Riverside streets', 'No power since this morning.', 150, 5, 0],
  ['malanday', 'flood', 'gutter', 'Main road by the covered court', 'Clogged drain. Still passable.', 95, 1, 2],
  ['malanday', 'road', undefined, 'Side street behind the market', 'Fallen branch blocking one lane.', 260, 2, 0],
  ['santolan', 'water', undefined, 'Upper streets', 'Low water pressure.', 330, 2, 1],
  ['bagong-silangan', 'flood', 'knee', 'Creekside homes', 'Knee-deep near the creek. Families moved to higher ground.', 70, 6, 0],
  ['ermita', 'flood', 'half_knee', 'Corner near the park', 'Water collects here after heavy rain.', 120, 2, 0],
  ['lahug', 'power', undefined, 'Streets near the elementary school', 'Brownout. Crew is on site.', 55, 4, 0],
  ['lahug', 'road', undefined, 'Uphill road', 'Small landslide. One lane open.', 200, 3, 0],
  ['subangdaku', 'flood', 'gutter', 'Highway service road', 'Gutter-deep water after the rain.', 880, 0, 3],
  ['tabunok', 'water', undefined, 'Near the public market', 'No water since last night.', 420, 3, 0],
  ['carmen', 'flood', 'half_tire', 'Low road by the river', 'Motorcycles are turning back.', 30, 2, 0],
]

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
]

const build = (rows: Row[], origin: 'sample' | 'demo', now: number): Report[] =>
  rows.map(([barangayId, category, floodDepth, location, summary, minutesAgo, still, subsided], i) => ({
    id: `${origin}-${i + 1}`,
    barangayId,
    category,
    ...(floodDepth && { floodDepth }),
    location,
    summary,
    still,
    subsided,
    createdAt: now - minutesAgo * 60_000,
    origin,
    sync: 'synced',
  }))

export const sampleReports = (now: number) => build(SAMPLES, 'sample', now)
export const demoReports = (now: number) => build(DEMO, 'demo', now)
