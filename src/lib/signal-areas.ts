import { plain, TOWNS, type Town } from './places'

/**
 * Reads one area the way PAGASA writes it, such as "Cebu", "the rest of Cebu", "mainland Cagayan" or
 * "the northern portion of Cebu (Bogo City, Danao City)", and says if a town is in it.
 *
 * Safety rule: words that are not understood are 'unclear', never 'no'.
 */
export type Fit = 'yes' | 'no' | /** Part of this province, but not this town. */ 'elsewhere' | /** May include this town. */ 'unclear'

const PROVINCES = new Map([...new Set(TOWNS.map((t) => t.province))].map((p) => [plain(p), [p]]))
for (const [alias, provinces] of Object.entries({
  ncr: ['Metro Manila'], 'metropolitan manila': ['Metro Manila'], 'national capital region': ['Metro Manila'],
  'western samar': ['Samar'], 'north cotabato': ['Cotabato'], 'compostela valley': ['Davao de Oro'], 'mt province': ['Mountain Province'],
  dinagat: ['Dinagat Islands'], maguindanao: ['Maguindanao del Norte', 'Maguindanao del Sur'],
})) PROVINCES.set(alias, provinces)

/** Island groups PAGASA names on their own, with the towns on them. */
const ISLANDS: Record<string, [province: string, towns: string[]]> = {
  babuyan: ['Cagayan', ['Calayan']],
  polillo: ['Quezon', ['Burdeos', 'Jomalig', 'Panukulan', 'Patnanungan', 'Polillo']],
  lubang: ['Occidental Mindoro', ['Lubang', 'Looc']],
  calamian: ['Palawan', ['Busuanga', 'Coron', 'Culion', 'Linapacan']],
  cuyo: ['Palawan', ['Cuyo', 'Magsaysay', 'Agutaya']],
  kalayaan: ['Palawan', ['Kalayaan']],
  cagayancillo: ['Palawan', ['Cagayancillo']],
  ticao: ['Masbate', ['Batuan', 'Monreal', 'San Fernando', 'San Jacinto']],
  burias: ['Masbate', ['Claveria', 'San Pascual']],
  caluya: ['Antique', ['Caluya']],
  bantayan: ['Cebu', ['Bantayan', 'Madridejos', 'Santa Fe']],
  camotes: ['Cebu', ['Pilar', 'Poro', 'San Francisco', 'Tudela']],
  siargao: ['Surigao del Norte', ['Burgos', 'Dapa', 'Del Carmen', 'General Luna', 'Pilar', 'San Benito', 'San Isidro', 'Santa Monica']],
  'bucas grande': ['Surigao del Norte', ['Socorro']],
}
/** Other spellings of towns in PAGASA's lists. */
const TOWN_ALIASES: Record<string, string[]> = {
  'Muñoz': ['Science City of Muñoz'], Samal: ['Island Garden City of Samal'], Montalban: ['Rodriguez (Montalban)'], Rodriguez: ['Rodriguez (Montalban)'],
  Baliuag: ['Baliwag City'], 'Pinamungahan': ['Pinamungajan'], Bulakan: ['Bulacan'], Pigcawayan: ['Pigkawayan'], Tongkil: ['Banguingui'],
  Impasugong: ['Impasug-Ong'], 'San Jose de Buenavista': ['San Jose'], 'Mataas na Kahoy': ['Mataasnakahoy'], Sagnay: ['Sagñay'],
}
const ALIAS = new Map(Object.entries(TOWN_ALIASES).map(([name, towns]) => [plain(name), towns.map(plain)]))

/** Towns made in 2024, and the towns they came from. PAGASA's lists may still use only the old names. */
const CAME_FROM: Record<string, string[]> = {
  Pahamuddin: ['Pigkawayan', 'Pigcawayan'], Kadayangan: ['Midsayap'], Nabalawag: ['Midsayap'], 'Old Kaabakan': ['Kabacan'], Kapalawan: ['Carmen'],
  Malidegao: ['Pikit'], Ligawasan: ['Pikit'], Tugunan: ['Pikit', 'Aleosan'],
}
const cameFrom = (name: string, town: Town) => town.province === 'Cotabato' && !!CAME_FROM[town.name]?.some((old) => plain(old) === name)

const island = (name: string) => ISLANDS[name.replace(/ (islands?|is|group of islands)$/, '')]
const PLAIN = new Map(TOWNS.map((t) => [t, plain(t.name)]))
const isTown = (name: string, town: Town) => {
  const own = PLAIN.get(town)!
  return name === own || !!ALIAS.get(name)?.includes(own)
}
/** In a list of towns, "Lubang" is the town and "Lubang Is." is the island group. */
const listNames = (name: string, town: Town) => (/ (islands?|is)$/.test(name) ? onIsland(name, town) : isTown(name, town) || cameFrom(name, town))
const onIsland = (name: string, town: Town) => {
  const found = island(name)
  return !!found && found[0] === town.province && found[1].includes(town.name)
}

const DIRECTION = '(?:extreme |most of |entire )?(?:(?:north|south|east|west|central|middle)(?:east|west)?(?:ern|ernmost|most)?)'
const PART = new RegExp(`^(?:the )?((?:(?!\\bof\\b).)*?\\b(?:portions?|parts?|areas?|sections?|rest|remaining|remainder|entire|whole)\\b(?: (?:portions?|parts?|areas?))?) (?:of )?(?:the )?(.+)$`)
const LOOSE = new RegExp(`^${DIRECTION}(?:(?: and)? ${DIRECTION})* (.+)$`)
const WHOLE = /^(?:rest|remaining|remainder|entire|whole)(?: (?:portions?|parts?|areas?))?$/

/** Towns written in brackets after an area. */
const listed = (area: string) =>
  [...area.matchAll(/\(([^)]*)\)/g)].flatMap((m) => m[1].split(/[,;&/]|\band\b/i)).map(plain).filter(Boolean)

export function areaFit(area: string, town: Town): Fit {
  const towns = listed(area)
  const outside = area.replace(/\([^)]*\)/g, ' ')
  const [main, ...extra] = outside.split(/\bincluding\b/i).map((s) => plain(s).replace(/^(the )?((entire |whole )?province of )?/, ''))
  if (extra.some((name) => onIsland(name, town))) return 'yes'

  let name = main
  let partial = false
  // A province's own name wins, so "Northern Samar" is never read as the north of Samar.
  for (let i = 0; i < 3 && !PROVINCES.has(name) && !island(name); i++) {
    const part = PART.exec(name)
    const loose = part ? null : LOOSE.exec(name)
    if (!part && !loose) break
    if (loose || !WHOLE.test(part![1])) partial = true
    name = (part ? part[2] : loose![1]).trim()
  }
  const mainland = name.startsWith('mainland ')
  if (mainland) name = name.slice(9)

  const provinces = PROVINCES.get(name)
  const isle = island(name)
  // "Quezon City" is not Quezon province, and "Cebu City" is not all of Cebu.
  const city = /\bcity\b/i.test(outside) && !partial
  if (city || (!provinces && !isle)) {
    const same = TOWNS.filter((t) => isTown(name, t) && (!/\bcity\b/i.test(outside) || /\bCity\b/.test(t.name) || t.name === 'Cagayan de Oro' || t.name === 'Manila'))
    if (same.length === 0) return 'unclear'
    if (!same.includes(town)) return cameFrom(name, town) ? 'unclear' : 'no'
    return same.length > 1 || partial ? 'unclear' : 'yes'
  }

  const inside = provinces ? provinces.includes(town.province) : onIsland(name, town)
  if (!inside) return !provinces && isle![0] === town.province ? 'elsewhere' : 'no'
  if (mainland && Object.values(ISLANDS).some(([p, list]) => p === town.province && list.includes(town.name))) return 'elsewhere'
  if (towns.some((n) => listNames(n, town))) return 'yes'
  if (towns.length === 0) return partial ? 'unclear' : 'yes'
  // A name this list does not know may be this town, spelled another way.
  const known = (n: string) => !!island(n) || TOWNS.some((t) => t.province === town.province && isTown(n, t))
  return towns.every(known) ? 'elsewhere' : 'unclear'
}
