import { useEffect, useState, type ComponentProps, type ComponentType } from 'react'
import { currentSettings, useSettings } from '@/lib/settings'

type Drawings = typeof import('./art')
type Name = 'Scene' | 'Building' | 'FloodPerson' | 'Gauge' | 'CheckInArt' | 'Street' | 'Neighbor' | 'ProblemArt' | 'ProblemThumb'

let loaded: Drawings | undefined
const load = async () => (loaded ??= await import('./art'))

/**
 * One drawing, downloaded separately from the page. It shows nothing while loading, when the download fails and in
 * Ultra-Lite, so whatever holds it must already have its size and color.
 */
function onDemand<N extends Name>(name: N) {
  return function Art(props: ComponentProps<Drawings[N]> & object) {
    const { settings } = useSettings()
    const [art, setArt] = useState(loaded)
    useEffect(() => {
      let here = true
      if (!currentSettings().lite && !art) load().then((a) => here && setArt(a), () => {})
      return () => void (here = false)
    }, [settings.lite, art])
    if (settings.lite || !art) return null
    const Drawing = art[name] as ComponentType<object>
    return <Drawing {...props} />
  }
}

export const Scene = onDemand('Scene')
export const Building = onDemand('Building')
export const FloodPerson = onDemand('FloodPerson')
export const Gauge = onDemand('Gauge')
export const CheckInArt = onDemand('CheckInArt')
export const Street = onDemand('Street')
export const Neighbor = onDemand('Neighbor')
export const ProblemArt = onDemand('ProblemArt')
export const ProblemThumb = onDemand('ProblemThumb')
