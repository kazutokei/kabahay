export interface LatLng {
  lat: number
  lng: number
}

const RADIUS_KM = 6371
const rad = (degrees: number) => (degrees * Math.PI) / 180

/** Straight-line (haversine) distance. Roads are longer. */
export function distanceKm(a: LatLng, b: LatLng): number {
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2
  return 2 * RADIUS_KM * Math.asin(Math.sqrt(h))
}
