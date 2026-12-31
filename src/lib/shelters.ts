import data from './centers-data.json'
import { distanceKm } from './geo'
import type { LatLng } from './places'

/** Which building to draw. */
export type ShelterKind = 'court' | 'school' | 'hall'

/** A real center, as marked by OpenStreetMap volunteers. Nothing here can say if it is open or has space. */
export interface Shelter extends LatLng {
  id: string
  name: string
  kind: ShelterKind
  address: string
}
export type NearShelter = Shelter & { km: number }

const KIND: Record<string, ShelterKind> = { c: 'court', s: 'school', h: 'hall' }

/** Refreshed with `npm run centers`. */
export const SHELTERS: Shelter[] = (data.rows as [string, string, number, number, string][]).map(([name, kind, lat, lng, address], i) => ({
  id: `center-${i + 1}`, name, kind: KIND[kind], lat, lng, address,
}))
/** The day the list was taken from OpenStreetMap. */
export const CHECKED = Date.parse(data.checked)

/** Close enough to reach in a storm. Past the second distance, a center is no help at all. */
export const NEAR_KM = 5
export const FAR_KM = 30
const MOST_FARTHER = 20

export function findShelters(from: LatLng): { near: NearShelter[]; farther: NearShelter[] } {
  const found = SHELTERS.map((s) => ({ ...s, km: distanceKm(from, s) }))
    .filter((s) => s.km <= FAR_KM)
    .sort((a, b) => a.km - b.km)
  return { near: found.filter((s) => s.km <= NEAR_KM), farther: found.filter((s) => s.km > NEAR_KM).slice(0, MOST_FARTHER) }
}
