import { expect, test } from 'vitest'
import { cleanBarangay, findTown, getTown, nearestTowns, OLD_BARANGAYS, placeName, searchTowns, TOWNS } from '@/lib/places'

const names = (q: string) => searchTowns(q).map((t) => t.id)

test('every city and town, all inside the Philippines, with unique ids', () => {
  expect(TOWNS).toHaveLength(1642)
  expect(new Set(TOWNS.map((t) => t.id)).size).toBe(1642)
  expect(new Set(TOWNS.map((t) => t.province)).size).toBe(83)
  for (const t of TOWNS) {
    expect(t.lat, t.id).toBeGreaterThan(4.5)
    expect(t.lat, t.id).toBeLessThan(21.5)
    expect(t.lng, t.id).toBeGreaterThan(114) // Kalayaan, Palawan
    expect(t.lng, t.id).toBeLessThan(127)
  }
})

test('the first nine barangays all lead to a town', () => {
  for (const id of Object.keys(OLD_BARANGAYS)) expect(findTown(id), id).toBeDefined()
  expect(getTown('lahug').id).toBe('Cebu City, Cebu')
})

test('search forgives accents, "City", short forms and capitals', () => {
  expect(names('las pinas')[0]).toBe('Las Piñas City, Metro Manila')
  expect(names('City of Davao')[0]).toBe('Davao City, Davao del Sur')
  expect(names('MARIKINA CITY')).toEqual(['Marikina City, Metro Manila'])
  expect(names('sta cruz').every((n) => n.startsWith('Santa Cruz'))).toBe(true)
  expect(names('munoz')[0]).toBe('Science City of Muñoz, Nueva Ecija')
  expect(names('montalban')).toEqual(['Rodriguez (Montalban), Rizal'])
  expect(names('san jose antique')[0]).toBe('San Jose, Antique')
  expect(names('taclob')).toEqual(['Tacloban City, Leyte'])
  expect(names('zzz')).toEqual([])
  expect(names('  ')).toEqual([])
})

test('every town can be found by typing its own name', () => {
  for (const t of TOWNS) expect(searchTowns(`${t.name} ${t.province}`).map((x) => x.id), t.id).toContain(t.id)
}, 20_000)

test('the nearest town to a known landmark', () => {
  const first = (lat: number, lng: number) => nearestTowns({ lat, lng })[0].town.id
  expect(first(14.5826, 120.9787)).toBe('Manila, Metro Manila') // Rizal Park
  expect(first(10.2935, 123.9019)).toBe('Cebu City, Cebu') // Cebu Cathedral
  expect(first(7.0644, 125.6079)).toBe('Davao City, Davao del Sur') // San Pedro Cathedral
  expect(first(11.2433, 125.0040)).toBe('Tacloban City, Leyte')
})

test('Bisaya is offered where Cebuano is spoken', () => {
  for (const id of ['lahug', 'tabunok', 'carmen', 'Davao City, Davao del Sur', 'Dumaguete City, Negros Oriental']) expect(getTown(id).cebuano, id).toBe(true)
  for (const id of ['tumana', 'Iloilo City, Iloilo', 'Legazpi City, Albay', 'Baguio City, Benguet']) expect(getTown(id).cebuano, id).toBe(false)
})

test('place names in messages', () => {
  const marikina = getTown('tumana')
  expect(placeName(marikina, 'Tumana')).toBe('Brgy. Tumana, Marikina City')
  expect(placeName(marikina)).toBe('Marikina City, Metro Manila')
  for (const typed of ['Tumana', ' Brgy. Tumana ', 'brgy Tumana', 'Barangay  Tumana']) expect(cleanBarangay(typed)).toBe('Tumana')
  expect(cleanBarangay('Barangay 176')).toBe('176')
  expect(cleanBarangay('Bgy.')).toBe('')
})
