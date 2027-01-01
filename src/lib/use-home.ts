import { useMemo } from 'react'
import { useNow } from './clock'
import { demoForecast } from './demo'
import { useForecast } from './forecast-store'
import { homeState } from './home'
import { useSettings } from './settings'
import { matchSignal, useSignals } from './signals'

/** What Home shows right now. The header uses it too, so its color always matches the sky below it. */
export function useHome() {
  const { settings, town } = useSettings()
  const live = useForecast()
  const feed = useSignals()
  const now = useNow()
  const demo = settings.mode === 'demo'
  const forecast = demo ? demoForecast(town.id, now) : live.barangayId === town.id ? live.forecast : null
  const signal = matchSignal(now ? feed : null, town, now)
  const state = homeState({ demo, loading: live.loading, forecast, now, signal })
  const { sky, night, windy, water } = state.scene
  // The same object until the picture must change, so it is not redrawn twice a minute.
  const scene = useMemo(() => ({ sky, night, windy, water }), [sky, night, windy, water])
  return { ...state, scene, signal, forecast, now, demo, loading: live.loading }
}
