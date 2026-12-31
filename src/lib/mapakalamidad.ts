import { distanceKm } from './geo'
import { BARANGAYS } from './places'
import { LIMITS, type Category, type FloodDepth, type Report } from './reports'

export const MAPAKALAMIDAD_API = 'https://data.mapakalamidad.ph/reports?geoformat=geojson&timeperiod=604800'
const STORAGE_KEY = 'kabahay.mk.v1'
/** About one barangay across. Farther than this, the flood is somewhere else. */
const MAX_MATCH_KM = 2

interface MkFeature {
  type: 'Feature'
  geometry?: { type?: string; coordinates?: [number, number] }
  properties?: {
    pkey?: string | number
    created_at?: string
    disaster_type?: string
    title?: string | null
    text?: string | null
    status?: string
    report_data?: {
      flood_depth?: number | string
      report_type?: string
    } | null
    tags?: {
      instance_region_code?: string
      local_area_id?: string
    } | null
  }
}

interface MkResponse {
  statusCode?: number
  result?: {
    type?: string
    features?: MkFeature[]
  }
}

/** Maps MapaKalamidad flood depth (in centimeters) to KaBahay's 7-level MMDA flood scale. */
export function cmToFloodDepth(cm: number): FloodDepth {
  if (cm <= 20) return 'gutter'
  if (cm <= 30) return 'half_knee'
  if (cm <= 40) return 'half_tire'
  if (cm <= 60) return 'knee'
  if (cm <= 80) return 'tire'
  if (cm <= 110) return 'waist'
  return 'chest'
}

function mapCategory(disasterType?: string): Category {
  const t = (disasterType ?? '').toLowerCase()
  if (t === 'flood') return 'flood'
  return 'road'
}

function nearestBarangayId(lng: number, lat: number): string | null {
  let bestId: string | null = null
  let bestKm = Infinity
  for (const b of BARANGAYS) {
    const km = distanceKm({ lat, lng }, b)
    if (km < bestKm) {
      bestKm = km
      bestId = b.id
    }
  }
  return bestKm <= MAX_MATCH_KM ? bestId : null
}

/** Converts a MapaKalamidad GeoJSON response into KaBahay Report items. */
export function parseMapaKalamidad(payload: MkResponse): Report[] {
  const features = payload?.result?.features
  if (!Array.isArray(features)) return []

  const reports: Report[] = []
  for (const f of features) {
    const props = f?.properties
    const coords = f?.geometry?.coordinates
    if (!props?.pkey || !Array.isArray(coords) || coords.length < 2) continue

    const [lng, lat] = coords
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue

    const barangayId = nearestBarangayId(lng, lat)
    if (!barangayId) continue

    const createdAt = Date.parse(props.created_at ?? '')
    if (!Number.isFinite(createdAt)) continue

    const category = mapCategory(props.disaster_type)
    const rawDepth = props.report_data?.flood_depth
    const depthCm = rawDepth !== undefined && rawDepth !== null && rawDepth !== '' ? Number(rawDepth) : NaN
    const floodDepth = category === 'flood' && Number.isFinite(depthCm) && depthCm > 0 ? cmToFloodDepth(depthCm) : undefined

    const rawLoc = (props.title || props.tags?.instance_region_code || 'MapaKalamidad.ph').trim()
    const rawText = (props.text || '').trim()

    reports.push({
      id: `mk-${String(props.pkey)}`,
      barangayId,
      category,
      ...(floodDepth && { floodDepth }),
      location: rawLoc.slice(0, LIMITS.location),
      summary: rawText.slice(0, LIMITS.summary),
      still: 0,
      subsided: 0,
      createdAt,
      origin: 'live',
      sync: 'synced',
    })
  }
  return reports.sort((a, b) => b.createdAt - a.createdAt)
}

export function readLiveReportsCache(): Report[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Report[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function writeLiveReportsCache(reports: Report[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reports))
  } catch {
    // Ignore storage quota errors.
  }
}

export async function fetchLiveReports(): Promise<Report[] | null> {
  try {
    const res = await fetch(MAPAKALAMIDAD_API, { cache: 'no-store' })
    if (!res.ok) return null
    const data = (await res.json()) as MkResponse
    const reports = parseMapaKalamidad(data)
    writeLiveReportsCache(reports)
    return reports
  } catch {
    return null
  }
}
