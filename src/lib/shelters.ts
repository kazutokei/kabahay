import { distanceKm } from './geo'
import { getBarangay, type LatLng } from './places'

export const AMENITIES = ['generator', 'medical', 'water', 'pet_friendly', 'accessible'] as const
export type Amenity = (typeof AMENITIES)[number]
export const STATUSES = ['open', 'nearly_full', 'full'] as const
export type ShelterStatus = (typeof STATUSES)[number]

/** Which building to draw. */
export type ShelterKind = 'court' | 'school' | 'hall'
const kindOf = (name: string): ShelterKind => (/Court|Gym/.test(name) ? 'court' : /School/.test(name) ? 'school' : 'hall')

export interface Shelter extends LatLng {
  id: string
  name: string
  kind: ShelterKind
  barangayId: string
  address: string
  status: ShelterStatus
  occupiedFamilies: number
  maxFamilies: number
  amenities: Amenity[]
}

// Made-up places near each barangay's center. Names stay generic so that made-up
// occupancy is never attached to a real school or gym.
type Row = [barangayId: string, name: string, north: number, east: number, max: number, live: number, demo: number, amenities: Amenity[]]
const ROWS: Row[] = [
  ['tumana', 'Elementary School', 0.003, -0.002, 250, 0, 212, ['generator', 'medical', 'water', 'accessible']],
  ['tumana', 'Covered Court', -0.002, 0.003, 120, 0, 120, ['water', 'pet_friendly']],
  ['malanday', 'Elementary School', 0.002, 0.003, 300, 12, 288, ['generator', 'medical', 'water']],
  ['malanday', 'Barangay Hall', -0.003, 0.001, 60, 0, 31, ['generator', 'water', 'pet_friendly', 'accessible']],
  ['santolan', 'High School', 0.002, -0.002, 220, 0, 143, ['generator', 'medical', 'water', 'accessible']],
  ['santolan', 'Covered Court', -0.002, -0.001, 100, 0, 100, ['water']],
  ['bagong-silangan', 'Evacuation Building', 0.001, 0.002, 280, 25, 236, ['generator', 'medical', 'water', 'pet_friendly', 'accessible']],
  ['bagong-silangan', 'Covered Court', -0.004, -0.002, 110, 0, 64, ['water']],
  ['ermita', 'Community Center', 0.002, 0.002, 150, 0, 48, ['generator', 'medical', 'water', 'accessible']],
  ['lahug', 'Elementary School', 0.002, 0.002, 200, 0, 140, ['generator', 'medical', 'water', 'pet_friendly', 'accessible']],
  ['lahug', 'Covered Court', -0.003, 0.001, 90, 0, 90, ['water', 'pet_friendly']],
  ['subangdaku', 'Barangay Gym', 0.002, -0.002, 130, 0, 109, ['generator', 'water']],
  ['tabunok', 'High School', -0.002, 0.002, 240, 0, 97, ['generator', 'medical', 'water', 'accessible']],
  ['carmen', 'Community Center', 0.003, 0.001, 180, 8, 150, ['generator', 'medical', 'water', 'pet_friendly']],
]

const statusOf = (used: number): ShelterStatus => (used >= 1 ? 'full' : used >= 0.8 ? 'nearly_full' : 'open')

export function getShelters(mode: 'live' | 'demo'): Shelter[] {
  return ROWS.map(([barangayId, name, north, east, maxFamilies, live, demo, amenities], i) => {
    const b = getBarangay(barangayId)
    const occupiedFamilies = mode === 'demo' ? demo : live
    return {
      id: `shelter-${i + 1}`,
      name: `Sample ${name}`,
      kind: kindOf(name),
      barangayId,
      address: `Brgy. ${b.name}, ${b.city}`,
      lat: b.lat + north,
      lng: b.lng + east,
      status: statusOf(occupiedFamilies / maxFamilies),
      occupiedFamilies,
      maxFamilies,
      amenities,
    }
  })
}

export interface ShelterFilters {
  city?: string
  status?: ShelterStatus
  amenities?: Amenity[]
}
export type NearShelter = Shelter & { km: number }

export function findShelters(list: Shelter[], from: LatLng, { city, status, amenities = [] }: ShelterFilters): NearShelter[] {
  return list
    .filter((s) => !city || getBarangay(s.barangayId).city === city)
    .filter((s) => !status || s.status === status)
    .filter((s) => amenities.every((a) => s.amenities.includes(a)))
    .map((s) => ({ ...s, km: distanceKm(from, s) }))
    .sort((a, b) => a.km - b.km)
}

/** From a list that is already nearest first. */
export const nearestWithSpace = (list: NearShelter[]) => list.find((s) => s.status !== 'full')
