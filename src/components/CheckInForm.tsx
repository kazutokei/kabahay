'use client'
import { Check, ChevronDown, ChevronRight, Copy, ExternalLink, LocateFixed, Pencil, Phone, Share2, Users, X } from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react'
import {
  CHECKIN_LIMITS,
  SAFETY_STATUSES,
  checkInMessage,
  encodeCheckIn,
  validateCheckIn,
  type CheckIn,
  type CheckInErrors,
  type SafetyStatus,
} from '@/lib/checkin'
import { useCircle } from '@/lib/circle'
import { usePeople } from '@/lib/people'
import type { T } from '@/lib/i18n'
import type { CardKey } from '@/lib/i18n/card'
import { focusOnShow } from '@/lib/on-show'
import { siteOrigin } from '@/lib/native'
import { useSettings } from '@/lib/settings'
import { manilaDateTime } from '@/lib/time'
import { CheckInArt } from './Drawings'
import { Disclosure } from './Disclosure'
import { Field } from './Field'
import { Notice } from './Notice'
import { TextPeople } from './TextPeople'

const NAME_KEY = 'kabahay.name.v1'
const HEADLINE: Record<SafetyStatus, CardKey> = {
  safe_home: 'card.safeHome',
  safe_elsewhere: 'card.safeAway',
  evacuation_center: 'card.evac',
  need_assistance: 'card.help',
}

interface BatteryManager {
  level: number
}
type NavigatorWithBattery = Navigator & { getBattery?: () => Promise<BatteryManager> }

function readSavedName(): string {
  try {
    return localStorage.getItem(NAME_KEY) ?? ''
  } catch {
    return ''
  }
}

function saveName(name: string) {
  try {
    localStorage.setItem(NAME_KEY, name)
  } catch {
    // Storage may be blocked; keep working without throwing.
  }
}

const noopSubscribe = () => () => {}

export function CheckInForm({ onCircle }: { onCircle(): void }) {
  // The finished page cannot know about a circle, so the line waits until the phone's own data is read.
  const read = useSyncExternalStore(noopSubscribe, () => true, () => false)
  const circle = useCircle()
  const people = usePeople()
  const { settings, t, place: defaultPlace } = useSettings()
  const savedName = useSyncExternalStore(noopSubscribe, readSavedName, () => '')
  const [typedName, setTypedName] = useState<string | null>(null)
  const [place, setPlace] = useState<string | null>(null)
  /** Where they are when not at home. Kept apart, so it is never sent as "safe at home". */
  const [awayPlace, setAwayPlace] = useState('')
  const [status, setStatus] = useState<SafetyStatus | null>(null)
  const [battery, setBattery] = useState('')
  const [note, setNote] = useState('')
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null)
  const [pinState, setPinState] = useState<'idle' | 'asking' | 'failed'>('idle')
  const [chooseError, setChooseError] = useState(false)
  const [changing, setChanging] = useState(false)
  const [more, setMore] = useState(false)
  const [errors, setErrors] = useState<CheckInErrors>({})
  const [created, setCreated] = useState<CheckIn | null>(null)
  const [feedback, setFeedback] = useState<'copied' | 'linkCopied' | 'copyFailed' | null>(null)
  const [showLinkBox, setShowLinkBox] = useState(false)

  const batteryTouched = useRef(false)
  const msgRef = useRef<HTMLTextAreaElement>(null)
  const linkRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const nav = navigator as NavigatorWithBattery
    if (!nav.getBattery) return
    let active = true
    nav
      .getBattery()
      .then((b) => {
        if (!active || batteryTouched.current) return
        const pct = Math.round(b.level * 100)
        if (pct >= 0 && pct <= 100) setBattery(String(pct))
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const name = typedName ?? savedName
  const away = status === 'safe_elsewhere'
  const currentPlace = away ? awayPlace : (place ?? defaultPlace)
  const clearError = (field: keyof CheckIn) => {
    if (!errors[field]) return
    setErrors((prev) => {
      const next = { ...prev }
      delete next[field]
      return next
    })
  }
  const messageError = (field: keyof CheckIn) => errors[field] && t(errors[field])

  const askPin = () => {
    const failed = () => setPinState('failed')
    if (!navigator.geolocation) return failed()
    setPinState('asking')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPin({ lat: coords.latitude, lng: coords.longitude })
        setPinState('idle')
      },
      failed,
      { timeout: 15_000, maximumAge: 120_000 },
    )
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!status) {
      setChooseError(true)
      return document.getElementById('safe-status')?.focus()
    }
    const trimmedBatt = battery.trim()
    const parsedBatt = trimmedBatt === '' ? undefined : Number(trimmedBatt)
    const candidate: CheckIn = {
      name: name.trim(),
      place: currentPlace.trim(),
      status,
      ...(parsedBatt !== undefined && { battery: parsedBatt }),
      ...(note.trim() && { note }),
      ...(pin && { lat: pin.lat, lng: pin.lng }),
      lang: settings.lang,
      at: Date.now(),
    }
    const found = validateCheckIn(candidate)
    setErrors(found)
    const first = (['name', 'place', 'battery', 'note'] as const).find((k) => found[k])
    if (first) {
      if (first === 'battery' || first === 'note') setMore(true)
      // The field may be inside a part that is only now opening.
      return requestAnimationFrame(() => document.getElementById(`safe-${first}`)?.focus())
    }
    saveName(candidate.name)
    setCreated(candidate)
    setFeedback(null)
    setShowLinkBox(false)
    setChanging(false)
    window.scrollTo(0, 0)
  }

  if (created) {
    const liveCheckIn: CheckIn = { ...created, lang: settings.lang }
    const msg = checkInMessage(liveCheckIn)
    const hash = encodeCheckIn(liveCheckIn)
    const site = siteOrigin()
    const cardUrl = site && `${site}/card.html#${hash}`
    const help = liveCheckIn.status === 'need_assistance'

    const copyText = async (text: string, kind: 'copied' | 'linkCopied') => {
      try {
        if (!navigator.clipboard?.writeText) throw new Error('no clipboard')
        await navigator.clipboard.writeText(text)
        setFeedback(kind)
      } catch {
        setFeedback('copyFailed')
        if (kind === 'linkCopied') {
          setShowLinkBox(true)
          requestAnimationFrame(() => {
            linkRef.current?.focus()
            linkRef.current?.select()
          })
        } else {
          msgRef.current?.focus()
          msgRef.current?.select()
        }
      }
    }

    return (
      <section className="mx-auto w-full max-w-2xl">
        <div className={`bleed px-4 pt-4 pb-9 text-white md:rounded-t-lg md:px-6 ${help ? 'bg-call' : 'bg-[#14754a]'}`}>
          <p className="font-medium">{manilaDateTime(liveCheckIn.at)}</p>
          <h2 ref={focusOnShow} tabIndex={-1} className="title mt-1 text-[1.875rem] wrap-anywhere outline-none">
            {t(HEADLINE[liveCheckIn.status], { name: liveCheckIn.name })}
          </h2>
          <p className="mt-1.5 text-lg wrap-anywhere">{liveCheckIn.place}</p>
        </div>
        <div className="panel grid gap-4 md:rounded-t-none">
          {help && <CallFirst t={t} />}

          <div>
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="safe-output" className="font-semibold">
                {t('safe.message')}
              </label>
              <button type="button" className="link -my-1 gap-1.5" onClick={() => setCreated(null)}>
                <Pencil size={16} aria-hidden="true" />
                {t('safe.edit')}
              </button>
            </div>
            <textarea
              id="safe-output"
              ref={msgRef}
              readOnly
              rows={4}
              value={msg}
              spellCheck={false}
              onFocus={(e) => e.currentTarget.select()}
              className="bubble"
            />
          </div>

          <TextPeople message={msg} />

          <div className="grid gap-2 sm:grid-cols-2">
            <button type="button" className={`btn ${people.length ? 'btn-outline' : 'btn-main text-lg'}`} onClick={() => void copyText(msg, 'copied')}>
              {feedback === 'copied' ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
              {t('safe.copy')}
            </button>
            {cardUrl && (
              <button type="button" className="btn btn-outline" onClick={() => void copyText(cardUrl, 'linkCopied')}>
                <Share2 size={18} aria-hidden="true" />
                {t('safe.share')}
              </button>
            )}
          </div>

          <p
            role="status"
            aria-live="polite"
            className={feedback === 'copyFailed' ? 'error' : feedback ? 'font-semibold text-[#14754a] dark:text-[#6ee7b7]' : 'sr-only'}
          >
            {feedback && t(`safe.${feedback}`)}
          </p>

          {showLinkBox && cardUrl && (
            <input
              ref={linkRef}
              readOnly
              aria-label={t('safe.share')}
              value={cardUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="field bg-bg text-sm"
            />
          )}

          {cardUrl && (
            <Notice>
              <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <p className="font-semibold">{t('safe.linkWarning')}</p>
                <a
                  href={cardUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 font-semibold underline underline-offset-4 sm:-my-2"
                >
                  {t('safe.preview')}
                  <ExternalLink size={15} className="flex-none" aria-hidden="true" />
                </a>
              </div>
            </Notice>
          )}
        </div>
      </section>
    )
  }

  const help = status === 'need_assistance'
  const askName = changing || away || !savedName
  return (
    <form aria-label={t('safe.title')} noValidate onSubmit={submit} className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      {read && !circle && !help && (
        <button type="button" className="link -my-1 gap-2 self-start text-left" onClick={onCircle}>
          <Users size={18} className="flex-none" aria-hidden="true" />
          {t('safe.circleHint')}
          <ChevronRight size={18} className="flex-none" aria-hidden="true" />
        </button>
      )}
      <fieldset aria-describedby="safe-status-error">
        <legend>
          <h2 className="title text-[1.875rem]">{t('safe.status')}</h2>
        </legend>
        <p id="safe-status-error" role="alert" className="error mt-1 text-base">
          {chooseError && t('safe.chooseError')}
        </p>
        <div className="mt-2.5 grid gap-3">
          {SAFETY_STATUSES.map((s, i) => (
            <label key={s} className={`choice ${s === 'need_assistance' ? 'bg-[#7d1f27]' : 'bg-navy'}`}>
              <span className="absolute inset-0">
                <CheckInArt status={s} />
              </span>
              <input
                type="radio"
                id={i ? undefined : 'safe-status'}
                name="safe-status"
                checked={status === s}
                onChange={() => {
                  setStatus(s)
                  setChooseError(false)
                  clearError('place')
                }}
              />
              <span className="title relative max-w-[55%] min-w-min text-[1.375rem] lite:max-w-none">{t(`safe.${s}`)}</span>
              <span className="mark" aria-hidden="true" />
            </label>
          ))}
        </div>
      </fieldset>

      {help && <CallFirst t={t} />}

      {askName && (
        <Field id="safe-name" label={t('safe.name')} error={messageError('name')}>
          <input
            id="safe-name"
            className="field"
            maxLength={CHECKIN_LIMITS.name}
            autoComplete="name"
            aria-invalid={!!errors.name}
            aria-describedby="safe-name-error"
            value={name}
            onChange={(e) => {
              setTypedName(e.target.value)
              clearError('name')
            }}
          />
        </Field>
      )}
      {changing || away ? (
        <Field id="safe-place" label={t('safe.place')} error={messageError('place')}>
          <input
            id="safe-place"
            className="field"
            maxLength={CHECKIN_LIMITS.place}
            autoComplete="off"
            aria-invalid={!!errors.place}
            aria-describedby="safe-place-error"
            value={currentPlace}
            onChange={(e) => {
              if (away) setAwayPlace(e.target.value)
              else setPlace(e.target.value)
              clearError('place')
            }}
          />
        </Field>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 wrap-anywhere">{askName ? currentPlace : `${name}, ${currentPlace}`}</p>
          <button type="button" className="link flex-none" onClick={() => setChanging(true)}>
            {t('place.change')}
          </button>
        </div>
      )}

      <div className="border-y border-line">
        <button
          type="button"
          aria-expanded={more}
          aria-controls="safe-more-fields"
          onClick={() => setMore(!more)}
          className="flex min-h-12 w-full items-center gap-2 text-left font-semibold transition-transform duration-150 active:scale-[0.99]"
        >
          {t('safe.more')}
          {battery && !more && <span className="font-normal text-muted tabular-nums">{t('msg.battery', { n: battery })}</span>}
          <ChevronDown size={18} className={`ml-auto flex-none text-muted transition-transform duration-200 ${more ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        <Disclosure id="safe-more-fields" open={more}>
          <div className="grid gap-3 pt-1 pb-4">
            <div>
              {pin ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-panel/60 px-3 py-2 text-sm">
                  <span className="flex items-center gap-2 font-medium tabular-nums">
                    <LocateFixed size={16} className="flex-none text-brand" aria-hidden="true" />
                    {t('safe.gpsReady', { coords: `${pin.lat.toFixed(4)}, ${pin.lng.toFixed(4)}` })}
                  </span>
                  <button type="button" className="link -my-2 gap-1 text-sm" onClick={() => setPin(null)}>
                    <X size={15} aria-hidden="true" />
                    {t('safe.gpsRemove')}
                  </button>
                </div>
              ) : (
                <button type="button" className="btn btn-outline w-full sm:w-auto" disabled={pinState === 'asking'} onClick={askPin}>
                  <LocateFixed size={18} aria-hidden="true" />
                  {pinState === 'asking' ? t('app.loading') : t('safe.gpsAdd')}
                </button>
              )}
              {pinState === 'failed' && (
                <p role="alert" className="error mt-1">
                  {t('safe.gpsFailed')}
                </p>
              )}
            </div>
            <Field id="safe-battery" label={t('safe.battery')} error={messageError('battery')}>
              <input
                id="safe-battery"
                type="text"
                inputMode="numeric"
                className="field tabular-nums sm:max-w-44"
                maxLength={3}
                autoComplete="off"
                aria-invalid={!!errors.battery}
                aria-describedby="safe-battery-error"
                value={battery}
                onChange={(e) => {
                  batteryTouched.current = true
                  setBattery(e.target.value)
                  clearError('battery')
                }}
              />
            </Field>
            <Field id="safe-note" label={t('safe.note')} error={messageError('note')}>
              <textarea
                id="safe-note"
                className="field py-2"
                rows={2}
                maxLength={CHECKIN_LIMITS.note}
                aria-invalid={!!errors.note}
                aria-describedby="safe-note-error"
                value={note}
                onChange={(e) => {
                  setNote(e.target.value)
                  clearError('note')
                }}
              />
            </Field>
          </div>
        </Disclosure>
      </div>

      <button type="submit" className={`btn title text-lg ${help ? 'btn-line min-h-14' : 'btn-main in-reach md:static'}`}>
        {t(help ? 'safe.tellHelp' : 'safe.tell')}
      </button>
    </form>
  )
}

/** For someone in danger, calling comes before any message. */
export function CallFirst({ t }: { t: T }) {
  return (
    <div>
      <a href="tel:911" className="btn title min-h-15 w-full bg-call text-xl text-white">
        <Phone size={22} aria-hidden="true" />
        {t('call.911')}
      </a>
      <p className="mt-2 font-semibold">{t('card.noRescue')}</p>
    </div>
  )
}
