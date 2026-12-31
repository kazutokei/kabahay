'use client'
import { Info, LocateFixed, Map, SlidersHorizontal } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useConnection } from '@/lib/connection'
import { CITIES, placeName, type LatLng } from '@/lib/places'
import { useSettings } from '@/lib/settings'
import { AMENITIES, findShelters, getShelters, nearestWithSpace, STATUSES, type NearShelter, type ShelterFilters, type ShelterStatus } from '@/lib/shelters'
import { Chips } from './Chips'
import { Disclosure } from './Disclosure'
import { NearestShelter } from './NearestShelter'
import { SelectMenu } from './SelectMenu'
import { ShelterRow } from './ShelterRow'

const CITY_OPTIONS = CITIES.map((city) => ({ value: city, label: city }))

type MapComponent = typeof import('./ShelterMap').default
const NEARBY_KM = 30

export function SheltersView() {
  const { settings, t, barangay } = useSettings()
  const { status } = useConnection()
  const [filters, setFilters] = useState<ShelterFilters>({})
  const [gps, setGps] = useState<LatLng | null>(null)
  const [gpsState, setGpsState] = useState<'idle' | 'asking' | 'failed'>('idle')
  const [ShelterMap, setShelterMap] = useState<MapComponent | null>(null)
  const [mapFailed, setMapFailed] = useState(false)
  const [showMap, setShowMap] = useState(false)
  const [showFilters, setShowFilters] = useState(false)

  const from: LatLng = gps ?? barangay
  const found = useMemo(() => findShelters(getShelters(settings.mode), from, filters), [settings.mode, from, filters])
  const describe = useCallback((s: NearShelter) => `${s.name}, ${s.address}. ${t(`shelter.${s.status}`)}. ${t('shelter.sample')}`, [t])
  const offline = status === 'offline'
  const activeFilters = (filters.city ? 1 : 0) + (filters.status ? 1 : 0) + (filters.amenities?.length ?? 0)
  const nearest = nearestWithSpace(found)
  const others = found.filter((s) => s !== nearest)
  const groups = { nearby: others.filter((s) => s.km <= NEARBY_KM), farther: others.filter((s) => s.km > NEARBY_KM) }
  const canMap = !settings.lite && !offline

  const askGps = () => {
    const failed = () => setGpsState('failed')
    if (!navigator.geolocation) return failed()
    setGpsState('asking')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setGps({ lat: coords.latitude, lng: coords.longitude })
        setGpsState('idle')
      },
      failed,
      { timeout: 15_000, maximumAge: 300_000 },
    )
  }
  const toggleMap = async () => {
    setMapFailed(false)
    if (showMap) return setShowMap(false)
    try {
      if (!ShelterMap) {
        const loaded = await import('./ShelterMap')
        setShelterMap(() => loaded.default)
      }
      setShowMap(true)
    } catch {
      setMapFailed(true)
    }
  }
  const toggleAmenity = (a: (typeof AMENITIES)[number], on: boolean) =>
    setFilters((f) => ({ ...f, amenities: [...(f.amenities ?? []).filter((x) => x !== a), ...(on ? [a] : [])] }))
  const clear = (
    <button type="button" className="btn btn-outline w-full md:w-auto" onClick={() => setFilters({})}>
      {t('filter.clear')}
    </button>
  )

  const mapButton = canMap && (
    <button type="button" className="btn btn-line" aria-expanded={showMap} onClick={() => void toggleMap()}>
      <Map size={18} aria-hidden="true" />
      {t(showMap ? 'shelter.mapHide' : 'shelter.mapShow')}
    </button>
  )

  return (
    <>
      {nearest && <NearestShelter key={nearest.id} s={nearest} mapButton={mapButton} t={t} />}
      {!settings.lite && (offline || mapFailed) && <p className="text-sm text-muted">{t('shelter.mapOffline')}</p>}
      {showMap && ShelterMap && canMap && <ShelterMap shelters={found} from={barangay} label={t('shelter.mapLabel')} describe={describe} />}

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="min-w-[min(100%,12rem)] flex-1 text-sm leading-snug">
          <p className="flex gap-1.5 font-semibold">
            <Info size={18} className="flex-none text-brand" aria-hidden="true" />
            {t('shelter.sample')}
          </p>
          <p className="mt-0.5 text-muted">{gps ? t('shelter.fromGps') : t('shelter.from', { place: placeName(barangay) })}</p>
        </div>
        <button type="button" className="btn btn-card" aria-expanded={showFilters} aria-controls="filters" onClick={() => setShowFilters(!showFilters)}>
          <SlidersHorizontal size={18} aria-hidden="true" />
          <span>{t('filter.title')}</span>
          {activeFilters > 0 && <span className="rounded-[4px] bg-brand px-1.5 py-0.5 text-sm leading-none font-bold text-on-brand tabular-nums">{activeFilters}</span>}
        </button>
      </div>

      <Disclosure id="filters" open={showFilters}>
        <section aria-label={t('filter.title')} className="card">
          <div className="grid gap-4">
            <div className="border-b border-line pb-4">
              {gps ? (
                <button type="button" className="btn w-full md:w-auto" onClick={() => setGps(null)}>
                  {t('shelter.gpsOff')}
                </button>
              ) : (
                <button type="button" className="btn w-full md:w-auto" disabled={gpsState === 'asking'} onClick={askGps}>
                  <LocateFixed size={18} aria-hidden="true" />
                  {gpsState === 'asking' ? t('app.loading') : t('shelter.gps')}
                </button>
              )}
              <p className="mt-2 text-sm text-muted">{t('shelter.gpsNote')}</p>
              {gpsState === 'failed' && (
                <p role="alert" className="error mt-1">
                  {t('shelter.gpsFailed')}
                </p>
              )}
            </div>
            <Chips<ShelterStatus | ''>
              name="status"
              legend={t('filter.status')}
              value={filters.status ?? ''}
              onChange={(status) => setFilters({ ...filters, status: status || undefined })}
              options={[{ value: '', label: t('filter.all') }, ...STATUSES.map((s) => ({ value: s, label: t(`shelter.${s}`) }))]}
            />
            <fieldset>
              <legend className="mb-1.5 text-sm font-semibold">{t('filter.amenities')}</legend>
              <div className="flex flex-wrap gap-2">
                {AMENITIES.map((a) => (
                  <label key={a} className="pick chip">
                    <input type="checkbox" checked={filters.amenities?.includes(a) ?? false} onChange={(e) => toggleAmenity(a, e.target.checked)} />
                    {t(`amenity.${a}`)}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div className="md:w-72">
                <label htmlFor="city" className="mb-1 block text-sm font-semibold">
                  {t('filter.city')}
                </label>
                <SelectMenu
                  id="city"
                  placement="up"
                  value={filters.city ?? ''}
                  allLabel={t('filter.all')}
                  options={CITY_OPTIONS}
                  onChange={(city) => setFilters({ ...filters, city: city || undefined })}
                />
              </div>
              {clear}
            </div>
          </div>
        </section>
      </Disclosure>

      {found.length === 0 ? (
        <div className="card">
          <p className="mb-3 font-semibold">{t('shelter.empty')}</p>
          {clear}
        </div>
      ) : (
        !nearest && (
          <div className="card grid gap-3">
            <p className="text-lg leading-snug font-bold">{t('shelter.allFull')}</p>
            {mapButton}
          </div>
        )
      )}
      {groups.nearby.length > 0 && (
        <section aria-labelledby="nearby">
          <h2 id="nearby" className="place">
            {t('shelter.nearby')}
          </h2>
          {groups.nearby.map((s) => (
            <ShelterRow key={s.id} s={s} t={t} />
          ))}
        </section>
      )}
      {/* Too far to reach on foot in a storm, so these wait behind one tap unless someone is searching. */}
      {groups.farther.length > 0 && (
        <details open={activeFilters > 0 || !nearest || nearest.km > NEARBY_KM}>
          <summary className="min-h-12 content-center font-bold">{t('shelter.farther')}</summary>
          {groups.farther.map((s) => (
            <ShelterRow key={s.id} s={s} t={t} />
          ))}
        </details>
      )}
    </>
  )
}
