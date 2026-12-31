'use client'
import { LocateFixed, Map } from 'lucide-react'
import dynamic from 'next/dynamic'
import { useCallback, useMemo, useState } from 'react'
import { useConnection } from '@/lib/connection'
import { CITIES, placeName, type LatLng } from '@/lib/places'
import { useSettings } from '@/lib/settings'
import { AMENITIES, findShelters, getShelters, STATUSES, type NearShelter, type ShelterFilters, type ShelterStatus } from '@/lib/shelters'
import { PageTitle } from './PageTitle'
import { ShelterCard } from './ShelterCard'

const ShelterMap = dynamic(() => import('./ShelterMap'), { ssr: false })

export function SheltersView() {
  const { settings, t, barangay } = useSettings()
  const { status } = useConnection()
  const [filters, setFilters] = useState<ShelterFilters>({})
  const [gps, setGps] = useState<LatLng | null>(null)
  const [gpsState, setGpsState] = useState<'idle' | 'asking' | 'failed'>('idle')
  const [showMap, setShowMap] = useState(false)

  const from: LatLng = gps ?? barangay
  const found = useMemo(() => findShelters(getShelters(settings.mode), from, filters), [settings.mode, from, filters])
  const describe = useCallback((s: NearShelter) => `${s.name}, ${s.address}. ${t(`shelter.${s.status}`)}. ${t('shelter.sample')}`, [t])
  const offline = status === 'offline'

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
  const toggleAmenity = (a: (typeof AMENITIES)[number], on: boolean) =>
    setFilters((f) => ({ ...f, amenities: [...(f.amenities ?? []).filter((x) => x !== a), ...(on ? [a] : [])] }))
  const clear = (
    <button type="button" className="btn" onClick={() => setFilters({})}>
      {t('filter.clear')}
    </button>
  )

  return (
    <>
      <div>
        <PageTitle k="shelter.title" />
        <p className="mt-2 rounded-md bg-alert-yellow px-3 py-2 font-bold text-[#0b0b0c]">{t('shelter.sample')}</p>
      </div>

      <div>
        <p className="font-semibold">{gps ? t('shelter.fromGps') : t('shelter.from', { place: placeName(barangay) })}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
          {gps ? (
            <button type="button" className="btn" onClick={() => setGps(null)}>
              {t('shelter.gpsOff')}
            </button>
          ) : (
            <button type="button" className="btn" disabled={gpsState === 'asking'} onClick={askGps}>
              <LocateFixed size={20} aria-hidden="true" />
              {gpsState === 'asking' ? t('app.loading') : t('shelter.gps')}
            </button>
          )}
          {!settings.lite && !offline && (
            <button type="button" className="btn" aria-expanded={showMap} onClick={() => setShowMap(!showMap)}>
              <Map size={20} aria-hidden="true" />
              {t(showMap ? 'shelter.mapHide' : 'shelter.mapShow')}
            </button>
          )}
        </div>
        <p className="mt-2 text-sm text-muted">{t('shelter.gpsNote')}</p>
        <p role="alert" className="error">
          {gpsState === 'failed' && t('shelter.gpsFailed')}
        </p>
        {!settings.lite && offline && <p className="mt-1">{t('shelter.mapOffline')}</p>}
      </div>

      {showMap && !settings.lite && !offline && (
        <ShelterMap shelters={found} from={from} label={t('shelter.mapLabel')} describe={describe} />
      )}

      <details className="panel">
        <summary className="-m-4 flex min-h-12 items-center p-4 font-bold">{t('filter.title')}</summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="city" className="mb-1 block font-semibold">
              {t('filter.city')}
            </label>
            <select id="city" className="field" value={filters.city ?? ''} onChange={(e) => setFilters({ ...filters, city: e.target.value || undefined })}>
              <option value="">{t('filter.all')}</option>
              {CITIES.map((city) => (
                <option key={city}>{city}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="status" className="mb-1 block font-semibold">
              {t('filter.status')}
            </label>
            <select
              id="status"
              className="field"
              value={filters.status ?? ''}
              onChange={(e) => setFilters({ ...filters, status: (e.target.value || undefined) as ShelterStatus | undefined })}
            >
              <option value="">{t('filter.all')}</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t(`shelter.${s}`)}
                </option>
              ))}
            </select>
          </div>
          <fieldset className="sm:col-span-2">
            <legend className="font-semibold">{t('filter.amenities')}</legend>
            {AMENITIES.map((a) => (
              <label key={a} className="flex min-h-11 cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  className="size-6 accent-brand"
                  checked={filters.amenities?.includes(a) ?? false}
                  onChange={(e) => toggleAmenity(a, e.target.checked)}
                />
                {t(`amenity.${a}`)}
              </label>
            ))}
          </fieldset>
          <div>{clear}</div>
        </div>
      </details>

      {found.length ? (
        <div className="grid gap-3">
          {found.map((s) => (
            <ShelterCard key={s.id} s={s} t={t} />
          ))}
        </div>
      ) : (
        <div className="panel">
          <p className="mb-3 font-semibold">{t('shelter.empty')}</p>
          {clear}
        </div>
      )}
    </>
  )
}
