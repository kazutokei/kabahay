import type { SceneLook } from './home'

export interface SkyColors {
  /** Top, middle and bottom of the sky. The header takes the top color. */
  stops: [string, string, string]
  /** White lettering, for skies dark enough to need it. */
  dark: boolean
}
type SkyName = 'clear' | 'cloudy' | 'rain' | 'clearNight' | 'cloudyNight' | 'rainNight' | 'storm'

/** Kept apart from the drawings, so the sky is there before they load. */
export const SKIES: Record<SkyName, SkyColors> = {
  clear: { stops: ['#8fc1dd', '#cfe5ec', '#f3ead6'], dark: false },
  cloudy: { stops: ['#a9bccb', '#c9d6de', '#e2e6e6'], dark: false },
  rain: { stops: ['#2c445c', '#46647c', '#7d98aa'], dark: true },
  clearNight: { stops: ['#0b1730', '#1c3353', '#3f5c7c'], dark: true },
  cloudyNight: { stops: ['#101d30', '#243a50', '#465f75'], dark: true },
  rainNight: { stops: ['#0f1d30', '#2a4257', '#4b687e'], dark: true },
  storm: { stops: ['#0d1b30', '#27435f', '#567791'], dark: true },
}

export const skyName = ({ sky, night }: Pick<SceneLook, 'sky' | 'night'>): SkyName => (sky === 'storm' ? sky : night ? `${sky}Night` : sky)
export const skyColors = (look: Pick<SceneLook, 'sky' | 'night'>) => SKIES[skyName(look)]
/** One plain color behind the words, then the sky changes over the drawing (--art is its room), so the two never meet in a band. */
export const skyGradient = ({ stops: [top, middle, bottom] }: SkyColors) =>
  `linear-gradient(${top} calc(100% - var(--art, 45%)), ${middle} calc(100% - var(--art, 45%) * 0.6), ${bottom})`
