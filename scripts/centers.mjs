/**
 * Refreshes src/lib/centers-data.json: evacuation centers in the Philippines, as marked by OpenStreetMap
 * volunteers. Run: npm run centers (about 8 minutes). Read the diff before committing it.
 *
 * The data is open under the ODbL, so the app must credit "OpenStreetMap contributors" beside the list.
 */
import { readFileSync, writeFileSync } from 'node:fs'

const OUT = 'src/lib/centers-data.json'
const HEADERS = { 'User-Agent': 'evacuation-center-list/1.0' }
const QUERY = `[out:json][timeout:50];
area["ISO3166-1"="PH"][admin_level=2]->.p;
(nwr["evacuation_center"](area.p); nwr["name"~"evacuation cent",i](area.p););
out tags center;`

// Not places to send a family: guesses, pick-up points, a camp from 1949, and shelters whose location should stay quiet.
const SKIP = /possible|pick.?up|crisis|rehabilitation|united nations|^open (basketball )?court$/i
const GONE = /^(abandoned|disused|demolished|construction|proposed|razed)(:|$)/
const usable = ({ tags: t = {} }) =>
  t.name?.trim() && t.evacuation_center !== 'no' && !t.highway && !SKIP.test(t.name) &&
  !Object.keys(t).some((k) => GONE.test(k)) && t.building !== 'construction' && t.landuse !== 'construction'

/** c = covered court, s = school, h = hall. Only decides which building is drawn. */
const kind = (t) =>
  t.amenity === 'school' || t.building === 'school' || /school|academy|paaralang/i.test(t.name) && !/court|gym/i.test(t.name) ? 's'
  : /sports|pitch/.test(t.leisure ?? '') || t.building === 'roof' || /court|gym/i.test(t.name) ? 'c' : 'h'

/** "EVACUATION CENTER" and "evacuation center" become "Evacuation Center". Other names stay as written. */
const tidy = (name) => {
  const s = name.trim().replace(/\s+/g, ' ')
  return s === s.toUpperCase() || s === s.toLowerCase() ? s.toLowerCase().replace(/(^|[\s(/-])\p{L}/gu, (c) => c.toUpperCase()) : s
}
const place = (...parts) => [...new Set(parts.filter(Boolean).map((p) => p.trim()))].join(', ')

async function placeOf(t, lat, lng) {
  const city = t['addr:city'] ?? t['addr:town'] ?? t['addr:municipality']
  const province = /district/i.test(t['addr:province'] ?? '') ? undefined : t['addr:province']
  if (city) return place(t['addr:barangay'] ?? t['addr:village'] ?? t['addr:quarter'], city, province)
  await new Promise((r) => setTimeout(r, 1100)) // Nominatim allows one request a second.
  const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&accept-language=en&lat=${lat}&lon=${lng}`, { headers: HEADERS, signal: AbortSignal.timeout(20_000) })
  if (!res.ok) throw new Error(`Nominatim: HTTP ${res.status}`)
  const { address: a = {} } = await res.json()
  return place(a.village ?? a.quarter ?? a.suburb ?? a.neighbourhood, a.city ?? a.town ?? a.municipality, a.state ?? a.province)
}

/** A file saved from the same query can be passed instead of asking Overpass again. */
async function load() {
  if (process.argv[2]) return JSON.parse(readFileSync(process.argv[2], 'utf8'))
  const res = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', headers: HEADERS, body: new URLSearchParams({ data: QUERY }), signal: AbortSignal.timeout(90_000) })
  if (!res.ok) throw new Error(`Overpass: HTTP ${res.status}`)
  return res.json()
}

const { elements, osm3s, remark } = await load()
if (remark) throw new Error(`Overpass stopped early: ${remark}`)
const rows = []
for (const e of elements.filter(usable)) {
  const lat = +(e.lat ?? e.center.lat).toFixed(5)
  const lng = +(e.lon ?? e.center.lon).toFixed(5)
  const name = tidy(e.tags.name)
  // One building is often marked twice, as a point and as an outline.
  if (rows.some((r) => r[0] === name && Math.abs(r[2] - lat) < 0.003 && Math.abs(r[3] - lng) < 0.003)) continue
  rows.push([name, kind(e.tags), lat, lng, await placeOf(e.tags, lat, lng)])
}
// A broken answer must never replace a good list.
if (rows.length < 400) throw new Error(`Only ${rows.length} centers. Nothing was written.`)
rows.sort((a, b) => a[4].localeCompare(b[4]) || a[0].localeCompare(b[0]) || a[2] - b[2])
writeFileSync(OUT, `{"checked":"${osm3s.timestamp_osm_base.slice(0, 10)}","rows":[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]}\n`)
console.log(`${rows.length} centers`)
