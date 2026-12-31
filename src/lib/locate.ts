import { useState } from 'react'
import type { LatLng } from './geo'

/** Asks the phone where it is, only when tapped. */
export function useLocate(onFound: (at: LatLng) => void) {
  const [state, setState] = useState<'idle' | 'asking' | 'failed'>('idle')
  const locate = () => {
    const failed = () => setState('failed')
    if (!navigator.geolocation) return failed()
    setState('asking')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setState('idle')
        onFound({ lat: coords.latitude, lng: coords.longitude })
      },
      failed,
      { timeout: 15_000, maximumAge: 300_000 },
    )
  }
  return { state, locate }
}
