export interface LatLng {
  lat: number
  lng: number
}
export interface Barangay extends LatLng {
  id: string
  name: string
  city: string
  region: string
  /** Cebuano-speaking area: KaBahay offers Bisaya once. */
  cebuano: boolean
}

// Approximate centers, checked against OpenStreetMap.
export const BARANGAYS: Barangay[] = [
  { id: 'tumana', name: 'Tumana', city: 'Marikina City', region: 'Metro Manila', lat: 14.6604, lng: 121.1008, cebuano: false },
  { id: 'malanday', name: 'Malanday', city: 'Marikina City', region: 'Metro Manila', lat: 14.6502, lng: 121.0937, cebuano: false },
  { id: 'santolan', name: 'Santolan', city: 'Pasig City', region: 'Metro Manila', lat: 14.6135, lng: 121.087, cebuano: false },
  { id: 'bagong-silangan', name: 'Bagong Silangan', city: 'Quezon City', region: 'Metro Manila', lat: 14.6979, lng: 121.1104, cebuano: false },
  { id: 'ermita', name: 'Ermita', city: 'Manila', region: 'Metro Manila', lat: 14.5786, lng: 120.9795, cebuano: false },
  { id: 'lahug', name: 'Lahug', city: 'Cebu City', region: 'Central Visayas', lat: 10.3309, lng: 123.8981, cebuano: true },
  { id: 'subangdaku', name: 'Subangdaku', city: 'Mandaue City', region: 'Central Visayas', lat: 10.3232, lng: 123.9245, cebuano: true },
  { id: 'tabunok', name: 'Tabunok', city: 'Talisay City', region: 'Central Visayas', lat: 10.2636, lng: 123.8398, cebuano: true },
  { id: 'carmen', name: 'Carmen', city: 'Cagayan de Oro', region: 'Northern Mindanao', lat: 8.481, lng: 124.637, cebuano: true },
]

export const CITIES = [...new Set(BARANGAYS.map((b) => b.city))]

export const getBarangay = (id: string): Barangay => BARANGAYS.find((b) => b.id === id) ?? BARANGAYS[0]

export const placeName = (b: Barangay) => `Brgy. ${b.name}, ${b.city}`
