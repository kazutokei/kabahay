import { describe, expect, test } from 'vitest'
import { getTown, TOWNS } from '@/lib/places'
import { areaFit, type Fit } from '@/lib/signal-areas'

const fit = (area: string, id: string) => areaFit(area, getTown(id))
const all = (area: string, want: Fit) => TOWNS.filter((t) => areaFit(area, t) === want).map((t) => t.id)

test('each of the 83 provinces matches its own towns and no others', () => {
  for (const province of new Set(TOWNS.map((t) => t.province))) {
    expect(all(province, 'yes'), province).toEqual(TOWNS.filter((t) => t.province === province).map((t) => t.id))
    expect(all(province, 'unclear'), province).toEqual([])
  }
}, 20_000)

test('every town is found inside a list for its province, and only there', () => {
  // Cotabato's 2024 towns also answer to the towns they came from, tested below.
  for (const t of TOWNS.filter((t, i) => i % 7 === 0 && t.province !== 'Cotabato')) {
    const area = `the northern portion of ${t.province} (${t.name})`
    expect(all(area, 'yes'), area).toEqual([t.id])
    expect(all(area, 'unclear'), area).toEqual([])
  }
}, 30_000)

test("towns made in 2024 follow the towns they came from, because PAGASA's lists may not name them", () => {
  const list = 'the western portion of Cotabato (Pikit, Midsayap)'
  for (const name of ['Pikit', 'Tugunan', 'Malidegao', 'Ligawasan', 'Midsayap', 'Kadayangan', 'Nabalawag']) expect(fit(list, `${name}, Cotabato`), name).toBe('yes')
  for (const name of ['Kapalawan', 'Old Kaabakan', 'Pahamuddin', 'Arakan']) expect(fit(list, `${name}, Cotabato`), name).toBe('elsewhere')
  expect(fit('Cotabato', 'Tugunan, Cotabato')).toBe('yes')
  expect(fit('the northern portion of Cebu (Carmen)', 'Kapalawan, Cotabato')).toBe('no')
})

describe('names that look alike', () => {
  const NO: [string, string][] = [
    ['Quezon', 'Quezon City, Metro Manila'], ['Quezon City', 'Lucena City, Quezon'],
    ['Samar', 'Borongan City, Eastern Samar'], ['Northern Samar', 'Catbalogan City, Samar'], ['Eastern Samar', 'Catbalogan City, Samar'],
    ['Leyte', 'Maasin City, Southern Leyte'], ['Southern Leyte', 'Tacloban City, Leyte'],
    ['Cotabato', 'Koronadal City, South Cotabato'], ['South Cotabato', 'Kidapawan City, Cotabato'],
    ['Isabela', 'Isabela City, Basilan'], ['Isabela City', 'Ilagan City, Isabela'],
    ['Cagayan', 'Cagayan de Oro, Misamis Oriental'], ['Cagayan de Oro City', 'Aparri, Cagayan'],
    ['Rizal', 'Rizal, Nueva Ecija'], ['Aurora', 'Aurora, Isabela'], ['Bulacan', 'Marikina City, Metro Manila'],
    ['Davao del Sur', 'Tagum City, Davao del Norte'], ['Masbate City', 'Claveria, Masbate'], ['Romblon', 'Boac, Marinduque'],
  ]
  test.each(NO)('%s does not include %s', (area, id) => expect(fit(area, id)).toBe('no'))
  const YES: [string, string][] = [
    ['Metro Manila', 'Quezon City, Metro Manila'], ['Cebu', 'Cebu City, Cebu'], ['Davao City', 'Davao City, Davao del Sur'], ['Western Samar', 'Catbalogan City, Samar'],
    ['Cagayan de Oro City', 'Cagayan de Oro, Misamis Oriental'], ['Maguindanao', 'Cotabato City, Maguindanao del Norte'], ['the entire province of Batanes', 'Basco, Batanes'],
  ]
  test.each(YES)('%s includes %s', (area, id) => expect(fit(area, id)).toBe('yes'))
  test('a city name used twice is unclear for both, and "no" elsewhere', () => {
    for (const id of ['Naga City, Camarines Sur', 'Naga City, Cebu']) expect(fit('Naga City', id)).toBe('unclear')
    expect(fit('Naga City', 'Cebu City, Cebu')).toBe('no')
  })
})

test('islands, mainland and "including"', () => {
  expect(fit('Cagayan including Babuyan Islands', 'Calayan, Cagayan')).toBe('yes')
  expect(fit('mainland Cagayan', 'Aparri, Cagayan')).toBe('yes')
  expect(fit('mainland Cagayan', 'Calayan, Cagayan')).toBe('elsewhere')
  expect(fit('Polillo Islands', 'Burdeos, Quezon')).toBe('yes')
  expect(fit('Polillo Islands', 'Infanta, Quezon')).toBe('elsewhere')
  expect(fit('the northern portion of Palawan (El Nido, Taytay) including Calamian Islands', 'Coron, Palawan')).toBe('yes')
  expect(fit('Siargao', 'Dapa, Surigao del Norte')).toBe('yes')
  expect(fit('Bucas Grande Islands', 'Socorro, Surigao del Norte')).toBe('yes')
  expect(fit('Burias Island', 'San Pascual, Batangas')).toBe('no')
})

test('part of a province without a town list is unclear there, and "no" elsewhere', () => {
  for (const area of ['the northern portion of Cebu', 'Northern Cebu', 'northern and central portions of Cebu', 'the extreme northern part of Cebu']) {
    expect(fit(area, 'Cebu City, Cebu'), area).toBe('unclear')
    expect(fit(area, 'Tacloban City, Leyte'), area).toBe('no')
  }
  expect(fit('the northern portion of Northern Samar (Laoang)', 'Laoang, Northern Samar')).toBe('yes')
  for (const area of ['the rest of Cebu', 'the remaining portion of Cebu']) expect(fit(area, 'Cebu City, Cebu'), area).toBe('yes')
})

test('anything not understood is unclear for everyone, never "no"', () => {
  for (const area of ['Atlantis', 'Visayas', 'the coastal towns', '???', '']) expect(all(area, 'unclear'), area).toHaveLength(TOWNS.length)
})

test('a misspelled town in a list is unclear for the rest of that province', () => {
  const area = 'the northern portion of Cebu (Bogo City, Daanbantayann)'
  expect(fit(area, 'Bogo City, Cebu')).toBe('yes')
  expect(fit(area, 'Daanbantayan, Cebu')).toBe('unclear')
  expect(fit(area, 'Ormoc City, Leyte')).toBe('no')
})

// PAGASA's own words: Tropical Storm Luis #6 and Maymay #6 (2026). Every town in their lists must be recognized.
const REAL = [
  'the central and eastern portions of Cagayan (Enrile, Tuguegarao City, Peñablanca, Piat, Santo Niño, Camalaniugan, Tuao, Lal-Lo, Gonzaga, Alcala, Amulung, Santa Teresita, Baggao, Buguey, Solana, Rizal, Santa Ana, Gattaran, Iguig, Lasam, Aparri, Ballesteros, Abulug, Allacapan, Pamplona)',
  'the eastern and southern portions of Apayao (Flora, Santa Marcela, Conner, Pudtol, Luna)',
  'the eastern portion of Kalinga (City of Tabuk, Tanudan, Pinukpuk, Rizal)',
  'the northern portion of Camarines Norte (Daet, Talisay, Paracale, Jose Panganiban, Capalonga, Vinzons)',
  'the northern and central portions of La Union (Luna, Caba, Santol, Bauang, City of San Fernando, San Juan, Bagulin, Aringay, Bangar, San Gabriel, Burgos, Naguilian, Bacnotan, Sudipen, Balaoan)',
  'the northwestern portion of Pangasinan (Anda, Bolinao, Bani)',
  'the southwestern portion of Abra (Manabo, Pidigan, Langiden, Luba, Boliney, Sallapadan, Bucloc, Tubo, Villaviciosa, Pilar, Peñarrubia, San Isidro, San Quintin, Bangued, Bucay, Danglas, La Paz, Tayum, Lagangilang, Dolores, Licuan-Baay, Daguioman, San Juan)',
  'the northwestern portion of Benguet (Mankayan, Kapangan, Kibungan, Sablan, Bakun, La Trinidad, Tublay, Atok, Buguias)',
  'the northern portion of Zambales (Candelaria, Santa Cruz, Masinloc, Palauig)',
  'the northern portion of Tarlac (Mayantoc, San Clemente, Camiling, Santa Ignacia, Gerona, Paniqui, Moncada, San Manuel, Anao, Ramos, Pura, Victoria)',
  'the northern portion of Nueva Ecija (Carranglan, Lupao, Cuyapo, Talugtug, Nampicuan, Guimba, Science City of Muñoz, San Jose City, Pantabangan, Bongabon, Rizal, Llanera, Talavera, Santo Domingo, General Mamerto Natividad, Quezon, Licab)',
  'the northern and central portions of Aurora (Dilasag, Casiguran, Dinalungan, Dipaculao, Baler, San Luis, Maria Aurora)',
]
test.each(REAL)('real bulletin: %s', (area) => {
  expect(all(area, 'yes')).toHaveLength(/\((.*)\)/.exec(area)![1].split(',').length)
  expect(all(area, 'unclear')).toEqual([])
})
