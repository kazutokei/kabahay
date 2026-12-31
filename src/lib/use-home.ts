import { useMemo } from 'react'
import { useNow } from './clock'
import { demoForecast } from './demo'
import { useForecast } from './forecast-store'
import { homeState } from './home'
import { useSettings } from './settings'

/** What Home shows right now. The header uses it too, so its color always matches the sky below it. */
export function useHome() {
  const { settings, barangay } = useSettings()
  const live = useForecast()
  const now = useNow()
  const demo = settings.mode === 'demo'
  const forecast = demo ? demoForecast(barangay.id, now) : live.barangayId === barangay.id ? live.forecast : null
  const state = homeState({ demo, loading: live.loading, forecast, now })
  const { sky, night, windy, water } = state.scene
  // The same object until the picture must change, so it is not redrawn twice a minute.
  const scene = useMemo(() => ({ sky, night, windy, water }), [sky, night, windy, water])
  return { ...state, scene, forecast, now, demo, loading: live.loading }
}
