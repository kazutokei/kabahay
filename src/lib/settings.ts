import { useMemo, useSyncExternalStore } from 'react'
import { t, type Lang, type T } from './i18n'
import { BARANGAYS, getBarangay } from './places'
import { LEGAL_VERSION, SETTINGS_KEY } from './settings-key'

export { LEGAL_VERSION }

export interface Settings {
  barangayId: string
  barangayChosen: boolean
  lang: Lang
  lite: boolean
  theme: 'light' | 'dark'
  mode: 'live' | 'demo'
  bisayaOffered: boolean
  /** Date of the terms this person agreed to. Changing LEGAL_VERSION asks everyone again. */
  agreed: string
  tourDone: boolean
}

export const DEFAULTS: Settings = {
  barangayId: 'tumana',
  barangayChosen: false,
  lang: 'en',
  lite: false,
  theme: 'light',
  mode: 'live',
  bisayaOffered: false,
  agreed: '',
  tourDone: false,
}

const isBool = (v: unknown) => typeof v === 'boolean'
const oneOf = (...options: string[]) => (v: unknown) => options.includes(v as string)
const VALID: Record<keyof Settings, (v: unknown) => boolean> = {
  barangayId: oneOf(...BARANGAYS.map((b) => b.id)),
  barangayChosen: isBool,
  lang: oneOf('en', 'taglish', 'bisaya'),
  lite: isBool,
  theme: oneOf('light', 'dark'),
  mode: oneOf('live', 'demo'),
  bisayaOffered: isBool,
  agreed: (v) => typeof v === 'string',
  tourDone: isBool,
}

export function parseSettings(raw: string | null): Settings {
  let saved: unknown
  try {
    saved = JSON.parse(raw ?? '{}')
  } catch {
    return DEFAULTS
  }
  if (typeof saved !== 'object' || saved === null) return DEFAULTS
  const valid = Object.entries(saved).filter(([key, value]) => VALID[key as keyof Settings]?.(value))
  return { ...DEFAULTS, ...Object.fromEntries(valid) }
}

type MiniStorage = Pick<Storage, 'getItem' | 'setItem'>
interface State {
  settings: Settings
  canSave: boolean
}

export function createSettingsStore(getStorage: () => MiniStorage) {
  let state: State | undefined
  const listeners = new Set<() => void>()

  const read = (): State => {
    try {
      return { settings: parseSettings(getStorage().getItem(SETTINGS_KEY)), canSave: true }
    } catch {
      return { settings: DEFAULTS, canSave: false }
    }
  }
  const get = () => (state ??= read())
  const set = (next: State) => {
    state = next
    listeners.forEach((fn) => fn())
  }

  return {
    get,
    update(patch: Partial<Settings>) {
      const settings = { ...get().settings, ...patch }
      let canSave = true
      try {
        getStorage().setItem(SETTINGS_KEY, JSON.stringify(settings))
      } catch {
        canSave = false
      }
      set({ settings, canSave })
    },
    /** Another tab changed the settings. */
    reload: () => set(read()),
    subscribe(fn: () => void) {
      listeners.add(fn)
      return () => void listeners.delete(fn)
    },
  }
}

const store = createSettingsStore(() => window.localStorage)
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => e.key === SETTINGS_KEY && store.reload())
}
// The finished pages show the app itself; layout.tsx hides it until setup when nothing is saved yet.
const SERVER_STATE: State = { settings: { ...DEFAULTS, agreed: LEGAL_VERSION, tourDone: true }, canSave: true }

/** For effects, which can run before the page has caught up with the saved settings. */
export const currentSettings = () => store.get().settings

export function useSettings() {
  const state = useSyncExternalStore(store.subscribe, store.get, () => SERVER_STATE)
  return useMemo(() => {
    const { lang, barangayId } = state.settings
    const translate: T = (key, params) => t(lang, key, params)
    return { ...state, update: store.update, t: translate, barangay: getBarangay(barangayId) }
  }, [state])
}

export const shouldOfferBisaya = (s: Settings) =>
  getBarangay(s.barangayId).cebuano && s.lang !== 'bisaya' && !s.bisayaOffered
