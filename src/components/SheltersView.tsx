'use client'
import { LocateFixed, Map } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useConnection } from '@/lib/connection'
import { distanceKm } from '@/lib/geo'
import { placeName, type LatLng } from '@/lib/places'
import { useSettings } from '@/lib/settings'
import { CHECKED, FAR_KM, findShelters, type NearShelter } from '@/lib/shelters'
import { manilaDate } from '@/lib/time'
import { CallFirst, NearestShelter } from './NearestShelter'
import { ShelterRow } from './ShelterRow'

type MapComponent = typeof import('./ShelterMap').default

export function SheltersView() {
  const { settings, t, barangay } = useSettings()
  const { status } = useConnection()
  const [gps, setGps] = useState<LatLng | null>(null)
  const [gpsState, setGpsState] = useState<'idle' | 'asking' | 'failed'>('idle')
  const [ShelterMap, setShelterMap] = useState<MapComponent | null>(null)
  const [mapFailed, setMapFailed] = useState(false)
  const [showMap, setShowMap] = useState(false)

  const from: LatLng = gps ?? barangay
  const { near, farther } = useMemo(() => findShelters(from), [from])
  // The map asks OpenStreetMap for pictures of an area, so it always follows the barangay and never the phone's location.
  const onMap = useMemo(() => {
    const around = findShelters(barangay)
    return [...around.near, ...around.farther]
  }, [barangay])
  const describe = useCallback((s: NearShelter) => `${[s.name, s.address].filter(Boolean).join(', ')}. ${t('shelter.confirm')}`, [t])
  const offline = status === 'offline'
  const [nearest, ...others] = near
  const canMap = !settings.lite && !offline && onMap.length > 0 && (!gps || distanceKm(gps, barangay) <= FAR_KM)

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

  const mapButton = canMap && (
    <button type="button" className="btn btn-line" aria-expanded={showMap} onClick={() => void toggleMap()}>
      <Map size={18} aria-hidden="true" />
      {t(showMap ? 'shelter.mapHide' : 'shelter.mapShow')}
    </button>
  )

  return (
    <>
      {nearest ? (
        <NearestShelter key={nearest.id} s={nearest} mapButton={mapButton} t={t} />
      ) : (
        <section aria-labelledby="none-near">
          <h2 id="none-near" className="title text-[1.625rem] text-balance">
            {t('shelter.none')}
          </h2>
          <p className="mt-1.5 leading-snug">{t('shelter.noneHelp')}</p>
          {mapButton && <div className="mt-3 flex *:flex-auto">{mapButton}</div>}
        </section>
      )}
      {!settings.lite && onMap.length > 0 && (offline || mapFailed) && <p className="text-sm text-muted">{t('shelter.mapOffline')}</p>}
      {showMap && ShelterMap && canMap && <ShelterMap shelters={onMap} from={barangay} label={t('shelter.mapLabel')} describe={describe} />}

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="min-w-[min(100%,12rem)] flex-1 text-sm leading-snug">
          <p className="font-semibold">{gps ? t('shelter.fromGps') : t('shelter.from', { place: placeName(barangay) })}</p>
          <p className="mt-0.5 text-muted">{t('shelter.gpsNote')}</p>
        </div>
        {gps ? (
          <button type="button" className="btn btn-card" onClick={() => setGps(null)}>
            {t('shelter.gpsOff')}
          </button>
        ) : (
          <button type="button" className="btn btn-card" disabled={gpsState === 'asking'} onClick={askGps}>
            <LocateFixed size={18} aria-hidden="true" />
            {gpsState === 'asking' ? t('app.loading') : t('shelter.gps')}
          </button>
        )}
        {gpsState === 'failed' && (
          <p role="alert" className="error w-full">
            {t('shelter.gpsFailed')}
          </p>
        )}
      </div>

      {others.length > 0 && (
        <section aria-labelledby="nearby">
          <h2 id="nearby" className="place">
            {t('shelter.nearby')}
          </h2>
          {others.map((s) => (
            <ShelterRow key={s.id} s={s} t={t} />
          ))}
        </section>
      )}
      {/* Too far to reach on foot in a storm, so these wait behind one tap, even when nothing is nearer. */}
      {farther.length > 0 && (
        <details>
          <summary className="min-h-12 content-center font-bold">{t('shelter.farther')}</summary>
          {!nearest && <CallFirst t={t} />}
          {farther.map((s) => (
            <ShelterRow key={s.id} s={s} t={t} />
          ))}
        </details>
      )}
      <div className="text-sm text-muted">
        <p>{t('shelter.source', { date: manilaDate(CHECKED) })}</p>
        <a className="link" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
          © OpenStreetMap contributors
        </a>
      </div>
    </>
  )
}
