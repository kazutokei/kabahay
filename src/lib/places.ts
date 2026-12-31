import { distanceKm, type LatLng } from './geo'
import data from './towns-data.json'

export type { LatLng }

/** A city or town. PAGASA raises storm signals by province and town, so that is as fine as the list goes. */
export interface Town extends LatLng {
  /** "Marikina City, Metro Manila". Unique, and what the phone saves. */
  id: string
  name: string
  province: string
  /** Cebuano-speaking area: KaBahay offers Bisaya once. */
  cebuano: boolean
}

const CEBUANO = new Set([
  'Cebu', 'Bohol', 'Negros Oriental', 'Siquijor', 'Leyte', 'Southern Leyte', 'Camiguin', 'Bukidnon', 'Lanao del Norte', 'Misamis Occidental', 'Misamis Oriental',
  'Zamboanga del Norte', 'Zamboanga del Sur', 'Zamboanga Sibugay', 'Davao de Oro', 'Davao del Norte', 'Davao del Sur', 'Davao Occidental', 'Davao Oriental',
  'Agusan del Norte', 'Agusan del Sur', 'Dinagat Islands', 'Surigao del Norte', 'Surigao del Sur', 'Sarangani', 'South Cotabato',
])

export const TOWNS: Town[] = Object.entries(data as unknown as Record<string, [string, number, number][]>).flatMap(([province, rows]) =>
  rows.map(([name, lat, lng]) => ({ id: `${name}, ${province}`, name, province, lat, lng, cebuano: CEBUANO.has(province) })),
)

/** The nine barangays KaBahay started with. Phones and saved reports still use these ids. */
export const OLD_BARANGAYS: Record<string, [barangay: string, town: string]> = {
  tumana: ['Tumana', 'Marikina City, Metro Manila'],
  malanday: ['Malanday', 'Marikina City, Metro Manila'],
  santolan: ['Santolan', 'Pasig City, Metro Manila'],
  'bagong-silangan': ['Bagong Silangan', 'Quezon City, Metro Manila'],
  ermita: ['Ermita', 'Manila, Metro Manila'],
  lahug: ['Lahug', 'Cebu City, Cebu'],
  subangdaku: ['Subangdaku', 'Mandaue City, Cebu'],
  tabunok: ['Tabunok', 'Talisay City, Cebu'],
  carmen: ['Carmen', 'Cagayan de Oro, Misamis Oriental'],
}
/** Old town id to new, for phones that saved the old name. */
const RENAMED: Record<string, string> = {}

const BY_ID = new Map(TOWNS.map((town) => [town.id, town]))
export const findTown = (id: string) => BY_ID.get(OLD_BARANGAYS[id]?.[1] ?? RENAMED[id] ?? id)
export const DEFAULT_TOWN = 'Marikina City, Metro Manila'
export const getTown = (id: string): Town => findTown(id) ?? BY_ID.get(DEFAULT_TOWN)!

/** "Brgy. Tumana, Marikina City", or "Marikina City, Metro Manila" when no barangay was given. */
export const placeName = (town: Town, barangay = '') => (barangay ? `Brgy. ${barangay}, ${town.name}` : town.id)

/** People may type "Brgy. Tumana" or "Barangay Tumana". The app adds "Brgy." itself. */
export const cleanBarangay = (typed: string) => typed.replace(/\s+/g, ' ').trim().replace(/^(brgy|bgy|barangay)\b\.?\s*/i, '')

/** Lower case, without accents, dots or "City", so "Las Pinas" finds "Las Piñas City". */
export const plain = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[.'’]/g, '').replace(/[^a-z0-9]+/g, ' ')
    .replace(/\bsta\b/g, 'santa').replace(/\bsto\b/g, 'santo').replace(/\bgen\b/g, 'general').replace(/\bpres\b/g, 'president')
    .replace(/\b(city of|city|municipality of)\b/g, ' ').replace(/\s+/g, ' ').trim()

const SEARCH = TOWNS.map((town) => ({ town, name: plain(town.name), all: `${plain(town.name)} ${plain(town.province)}` }))

/** Towns for what was typed: names that start with it first, then any word, then the province. */
export function searchTowns(typed: string, limit = 30): Town[] {
  const q = plain(typed)
  if (!q) return []
  const words = q.split(' ')
  const rank = ({ name, all }: (typeof SEARCH)[number]) => {
    if (name === q) return 0
    if (name.startsWith(q)) return 1
    const parts = all.split(' ')
    if (!words.every((w) => parts.some((p) => p.startsWith(w)))) return -1
    return name.split(' ').some((p) => p.startsWith(words[0])) ? 2 : 3
  }
  return SEARCH.map((s) => ({ town: s.town, r: rank(s) })).filter(({ r }) => r >= 0).sort((a, b) => a.r - b.r).slice(0, limit).map(({ town }) => town)
}

/** Measured to town centers, so the first is a good guess, not a fact. People confirm it themselves. */
export const nearestTowns = (at: LatLng, count = 4): { town: Town; km: number }[] =>
  TOWNS.map((town) => ({ town, km: distanceKm(at, town) })).sort((a, b) => a.km - b.km).slice(0, count)
