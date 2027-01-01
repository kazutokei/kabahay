/**
 * Refreshes src/lib/towns-data.json: every city and town in the Philippines, by province, with the position of its center.
 * Run: npm run towns. Read the diff before committing it: storm signals are matched by these names,
 * and phones save the town by name, so a renamed town also needs a line in RENAMED (src/lib/places.ts).
 *
 * Names and provinces come from the government's place codes (PSGC), positions from Wikidata (CC0) by the same code.
 */
import { readFileSync, writeFileSync } from 'node:fs'

const OUT = 'src/lib/towns-data.json'
const HEADERS = { 'User-Agent': 'town-list/1.0', Accept: 'application/json' }
const PSGC = 'https://psgc.gitlab.io/api'
const QUERY = 'SELECT ?code ?coord WHERE { ?item wdt:P988 ?code ; wdt:P625 ?coord . }'

/** Towns whose code changed with their region, and positions Wikidata has more than 5 km off. Checked against OpenStreetMap. */
const POSITION = {
  'Bacolod City, Negros Occidental': [10.6765, 122.9509], 'La Carlota City, Negros Occidental': [10.4244, 122.9212], 'La Castellana, Negros Occidental': [10.323, 123.019],
  'Dauin, Negros Oriental': [9.19, 123.2653], 'Dumaguete City, Negros Oriental': [9.3068, 123.3054], 'Santa Catalina, Negros Oriental': [9.3331, 122.8638],
  'Siaton, Negros Oriental': [9.0643, 123.0341], 'Zamboanguita, Negros Oriental': [9.1, 123.199],
  'Datu Odin Sinsuat, Maguindanao del Norte': [7.024, 124.316], 'Sultan Kudarat, Maguindanao del Norte': [7.271, 124.292], 'Sultan sa Barongis, Maguindanao del Sur': [6.876, 124.603],
  'Dinalungan, Aurora': [16.14, 121.958], 'Dipaculao, Aurora': [15.848, 121.537], 'San Isidro, Isabela': [16.734, 121.635], 'Cauayan City, Isabela': [16.934, 121.774],
  'Basilisa, Dinagat Islands': [9.998, 125.51], 'Danao City, Cebu': [10.52, 124.029], 'Balamban, Cebu': [10.505, 123.713], 'Catmon, Cebu': [10.724, 124.014],
  'San Remigio, Cebu': [11.084, 123.937], 'Sibonga, Cebu': [10.017, 123.62], 'Danao, Bohol': [9.947, 124.221], 'Cabangan, Zambales': [15.159, 120.055],
  'San Vicente, Northern Samar': [12.273, 124.1], 'Castilla, Sorsogon': [12.979, 123.793], 'Hadji Panglima Tahil, Sulu': [6.111, 120.967], 'Banate, Iloilo': [11.001, 122.819],
  'San Joaquin, Iloilo': [10.587, 122.142], 'Naval, Biliran': [11.561, 124.395], 'Balbalan, Kalinga': [17.5, 121.202], 'Tomas Oppus, Southern Leyte': [10.305, 124.98],
}
/** Newer or clearer names than the list has. */
const NAME = {
  'City of Manila': 'Manila', Baliuag: 'Baliwag City', Calaca: 'Calaca City', Carmona: 'Carmona City', Rodriguez: 'Rodriguez (Montalban)',
  'Gen. Mariano Alvarez': 'General Mariano Alvarez', 'Pio v. Corpuz': 'Pio V. Corpus', 'Pres. Manuel a. Roxas': 'President Manuel A. Roxas',
  Bacungan: 'Leon B. Postigo', 'Don Victoriano Chiongbian': 'Don Victoriano', 'Sen. Ninoy Aquino': 'Senator Ninoy Aquino', 'Tagoloan Ii': 'Tagoloan II',
  'Gen. s.k. Pendatun': 'General Salipada K. Pendatun', Pagagawan: 'Datu Montawal', 'Old Panamao': 'Panamao', Tongkil: 'Banguingui', 'Vincenzo a. Sagun': 'Vincenzo A. Sagun', 'City of Cagayan De Oro': 'Cagayan de Oro',
  'Sergio osmeña Sr.': 'Sergio Osmeña Sr.', 'City of Sto. Tomas': 'Santo Tomas City', 'Sto. Tomas': 'Santo Tomas',
}
/** Maguindanao became two provinces in 2022. */
const MAGUINDANAO_NORTH = ['Barira', 'Buldon', 'Datu Blah T. Sinsuat', 'Datu Odin Sinsuat', 'Kabuntalan', 'Matanog', 'Northern Kabuntalan', 'Parang', 'Sultan Kudarat', 'Sultan Mastura', 'Talitay', 'Upi']

/**
 * Eight towns made in 2024 from barangays that had joined the Bangsamoro region. The place codes do not have them yet.
 * Positions from Wikipedia, checked against OpenStreetMap. They lie inside Cotabato province, which is how PAGASA's areas cover them.
 */
const NEW_TOWNS = {
  Cotabato: [
    ['Kadayangan', 7.125, 124.475], ['Kapalawan', 7.242, 124.792], ['Ligawasan', 6.975, 124.683], ['Malidegao', 7.061, 124.678],
    ['Nabalawag', 7.106, 124.494], ['Old Kaabakan', 7.233, 124.845], ['Pahamuddin', 7.206, 124.375], ['Tugunan', 7.047, 124.614],
  ],
}

const small = (s) => s.replace(/ (De|Del|Of|Sa|Ng)(?= )/g, (w) => w.toLowerCase())
const townName = (name) => NAME[name] ?? small(/^City of /.test(name) ? `${name.slice(8)} City` : name)
const get = async (url, init) => {
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(90_000), ...init })
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
  return res.json()
}

/** Saved copies can be passed instead: towns.json provinces.json wikidata.json */
const saved = process.argv.slice(2).map((f) => JSON.parse(readFileSync(f, 'utf8')))
const [towns, provinces, wikidata] = saved.length === 3 ? saved : await Promise.all([
  get(`${PSGC}/cities-municipalities.json`),
  get(`${PSGC}/provinces.json`),
  get('https://query.wikidata.org/sparql', { method: 'POST', headers: { ...HEADERS, Accept: 'application/sparql-results+json' }, body: new URLSearchParams({ query: QUERY }) }),
])
const position = new Map(wikidata.results.bindings.map((b) => [b.code.value, b.coord.value.match(/-?[\d.]+/g).map(Number).reverse()]))
const provinceNames = new Map(provinces.map((p) => [p.code, small(p.name)]))

function provinceOf(t) {
  if (t.regionCode === '130000000') return 'Metro Manila'
  if (t.name === 'City of Isabela') return 'Basilan'
  if (t.name === 'City of Cotabato') return 'Maguindanao del Norte'
  const name = provinceNames.get(t.provinceCode)
  if (name === 'Maguindanao') return MAGUINDANAO_NORTH.includes(t.name) ? 'Maguindanao del Norte' : 'Maguindanao del Sur'
  if (!name) throw new Error(`No province for ${t.name}`)
  return name
}

const out = {}
for (const t of towns) {
  const name = townName(t.name)
  const province = provinceOf(t)
  const at = POSITION[`${name}, ${province}`] ?? position.get(t.psgc10DigitCode) ?? position.get(t.code)
  if (!at) throw new Error(`No position for ${t.name} ${t.psgc10DigitCode}`)
  ;(out[province] ??= []).push([name, +at[0].toFixed(3), +at[1].toFixed(3)])
}
for (const [province, rows] of Object.entries(NEW_TOWNS)) {
  for (const row of rows) if (!out[province].some(([name]) => name === row[0])) out[province].push(row)
}
const order = new Intl.Collator('en').compare
const lines = Object.keys(out).sort(order).map((p) => `${JSON.stringify(p)}:[\n${out[p].sort((a, b) => order(a[0], b[0])).map((r) => JSON.stringify(r)).join(',\n')}\n]`)
writeFileSync(OUT, `{\n${lines.join(',\n')}\n}\n`)
console.log(`${Object.values(out).flat().length} towns in ${lines.length} provinces`)
