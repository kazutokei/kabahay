'use client'
import { LocateFixed, Map, SlidersHorizontal } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useConnection } from '@/lib/connection'
import { CITIES, placeName, type LatLng } from '@/lib/places'
import { useSettings } from '@/lib/settings'
import { AMENITIES, findShelters, getShelters, STATUSES, type NearShelter, type ShelterFilters, type ShelterStatus } from '@/lib/shelters'
import { Chips } from './Chips'
import { Notice } from './Notice'
import { ShelterCard } from './ShelterCard'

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
  const nearby = useMemo(() => found.filter((s) => s.km <= NEARBY_KM), [found])
  const farther = useMemo(() => found.filter((s) => s.km > NEARBY_KM), [found])
  const splitGroups = !filters.city && nearby.length > 0 && farther.length > 0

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

  return (
    <>
      <Notice>
        <p className="font-semibold">{t('shelter.sample')}</p>
      </Notice>

      <div className="card flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-bold">{gps ? t('shelter.fromGps') : t('shelter.from', { place: placeName(barangay) })}</p>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3">
            {gps ? (
              <button type="button" className="link text-sm" onClick={() => setGps(null)}>
                {t('shelter.gpsOff')}
              </button>
            ) : (
              <button type="button" className="link gap-1.5 text-sm" disabled={gpsState === 'asking'} onClick={askGps}>
                <LocateFixed size={16} aria-hidden="true" />
                {gpsState === 'asking' ? t('app.loading') : t('shelter.gps')}
              </button>
            )}
            <span className="text-xs text-muted">{t('shelter.gpsNote')}</span>
          </div>
          {gpsState === 'failed' && (
            <p role="alert" className="error mt-1">
              {t('shelter.gpsFailed')}
            </p>
          )}
        </div>
        <div className="grid shrink-0 grid-cols-2 gap-2 md:flex">
          <button
            type="button"
            className="btn btn-outline"
            aria-expanded={showFilters}
            aria-controls="filters"
            onClick={() => setShowFilters(!showFilters)}
          >
            <SlidersHorizontal size={18} aria-hidden="true" />
            <span>{t('filter.title')}</span>
            {activeFilters > 0 && (
              <span className="rounded-[4px] bg-brand px-1.5 py-0.5 text-xs font-bold text-on-brand tabular-nums">{activeFilters}</span>
            )}
          </button>
          {!settings.lite && !offline && (
            <button type="button" className="btn btn-outline" aria-expanded={showMap} onClick={() => void toggleMap()}>
              <Map size={18} aria-hidden="true" />
              {t(showMap ? 'shelter.mapHide' : 'shelter.mapShow')}
            </button>
          )}
        </div>
      </div>
      {!settings.lite && (offline || mapFailed) && <p className="px-1 text-sm text-muted">{t('shelter.mapOffline')}</p>}

      <section id="filters" aria-label={t('filter.title')} hidden={!showFilters} className="card">
        <div className="grid gap-4">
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
              <select id="city" className="field" value={filters.city ?? ''} onChange={(e) => setFilters({ ...filters, city: e.target.value || undefined })}>
                <option value="">{t('filter.all')}</option>
                {CITIES.map((city) => (
                  <option key={city}>{city}</option>
                ))}
              </select>
            </div>
            {clear}
          </div>
        </div>
      </section>

      {showMap && ShelterMap && !settings.lite && !offline && (
        <ShelterMap shelters={found} from={barangay} label={t('shelter.mapLabel')} describe={describe} />
      )}

      {found.length ? (
        splitGroups ? (
          <div className="grid gap-5">
            <section className="grid gap-3">
              <h2 className="label-xs px-1 text-muted">{t('shelter.nearby')}</h2>
              <div className="grid gap-3 md:grid-cols-2 md:gap-4">
                {nearby.map((s) => (
                  <ShelterCard key={s.id} s={s} t={t} />
                ))}
              </div>
            </section>
            <section className="grid gap-3">
              <h2 className="label-xs px-1 text-muted">{t('shelter.farther')}</h2>
              <div className="grid gap-3 md:grid-cols-2 md:gap-4">
                {farther.map((s) => (
                  <ShelterCard key={s.id} s={s} t={t} />
                ))}
              </div>
            </section>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 md:gap-4">
            {found.map((s) => (
              <ShelterCard key={s.id} s={s} t={t} />
            ))}
          </div>
        )
      ) : (
        <div className="card">
          <p className="mb-3 font-semibold">{t('shelter.empty')}</p>
          {clear}
        </div>
      )}
    </>
  )
}
