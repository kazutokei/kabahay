import { useMemo, useSyncExternalStore } from 'react'
import { t, type Lang, type T } from './i18n'
import { cleanBarangay, DEFAULT_TOWN, findTown, getTown, OLD_BARANGAYS, placeName } from './places'
import { LEGAL_VERSION, SETTINGS_KEY } from './settings-key'

export { LEGAL_VERSION }

/** Long enough for real names, short enough for a text message. */
export const BARANGAY_MAX = 40

export interface Settings {
  /** A town's id. Weather, signals and shelters follow it. */
  town: string
  townChosen: boolean
  /** Typed by the person, optional. Only shown and sent in their own messages. */
  barangay: string
  lang: Lang
  lite: boolean
  /** 'auto' follows the phone. */
  theme: 'auto' | 'light' | 'dark'
  mode: 'live' | 'demo'
  bisayaOffered: boolean
  /** Date of the terms this person agreed to. Changing LEGAL_VERSION asks everyone again. */
  agreed: string
  tourDone: boolean
}

export const DEFAULTS: Settings = {
  town: DEFAULT_TOWN,
  townChosen: false,
  barangay: '',
  lang: 'en',
  lite: false,
  theme: 'auto',
  mode: 'live',
  bisayaOffered: false,
  agreed: '',
  tourDone: false,
}

const isBool = (v: unknown) => typeof v === 'boolean'
const oneOf = (...options: string[]) => (v: unknown) => options.includes(v as string)
const VALID: Record<keyof Settings, (v: unknown) => boolean> = {
  town: (v) => typeof v === 'string' && !!findTown(v),
  townChosen: isBool,
  barangay: (v) => typeof v === 'string' && v.length <= BARANGAY_MAX,
  lang: oneOf('en', 'taglish', 'bisaya'),
  lite: isBool,
  theme: oneOf('auto', 'light', 'dark'),
  mode: oneOf('live', 'demo'),
  bisayaOffered: isBool,
  agreed: (v) => typeof v === 'string',
  tourDone: isBool,
}

/** Phones that chose one of the first nine barangays keep it. A town that is no longer listed must be chosen again. */
function upgrade(saved: Record<string, unknown>): Record<string, unknown> {
  const { barangayId, barangayChosen, ...rest } = saved
  if (typeof barangayId === 'string' && rest.town === undefined) {
    const [barangay, town] = OLD_BARANGAYS[barangayId] ?? ['', undefined]
    return upgrade({ ...rest, town: town ?? barangayId, barangay, townChosen: barangayChosen })
  }
  return rest.town === undefined || VALID.town(rest.town) ? rest : { ...rest, townChosen: false, agreed: '' }
}

export function parseSettings(raw: string | null): Settings {
  let saved: unknown
  try {
    saved = JSON.parse(raw ?? '{}')
  } catch {
    return DEFAULTS
  }
  if (typeof saved !== 'object' || saved === null) return DEFAULTS
  const valid = Object.entries(upgrade(saved as Record<string, unknown>)).filter(([key, value]) => VALID[key as keyof Settings]?.(value))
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
    const { lang } = state.settings
    const town = getTown(state.settings.town)
    const barangay = cleanBarangay(state.settings.barangay)
    const translate: T = (key, params) => t(lang, key, params)
    return { ...state, update: store.update, t: translate, town, barangay, place: placeName(town, barangay) }
  }, [state])
}

const darkPhone = () => window.matchMedia('(prefers-color-scheme: dark)')
function watchPhone(fn: () => void) {
  const query = darkPhone()
  query.addEventListener('change', fn)
  return () => query.removeEventListener('change', fn)
}

/** The colors showing now. Choosing what the phone already uses goes back to following the phone. */
export function useTheme() {
  const { settings, update } = useSettings()
  const phone = useSyncExternalStore(watchPhone, () => (darkPhone().matches ? 'dark' : 'light'), () => 'light')
  const choose = (theme: 'light' | 'dark') => update({ theme: theme === phone ? 'auto' : theme })
  return [settings.theme === 'auto' ? phone : settings.theme, choose] as const
}

export const shouldOfferBisaya = (s: Settings) =>
  getTown(s.town).cebuano && s.lang !== 'bisaya' && !s.bisayaOffered
