'use client'
import { AlertTriangle, Building2, Check, Copy, ExternalLink, House, Pencil, Phone, Share2 } from 'lucide-react'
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
import type { CardKey } from '@/lib/i18n/card'
import { siteOrigin } from '@/lib/native'
import { placeName } from '@/lib/places'
import { useSettings } from '@/lib/settings'
import { manilaDateTime } from '@/lib/time'
import { Field } from './Field'
import { Notice } from './Notice'
import { YeroEdge } from './YeroEdge'

const NAME_KEY = 'silong.name.v1'
const STATUS_ICON = { safe_home: House, evacuation_center: Building2, need_assistance: AlertTriangle } as const
const HEADLINE: Record<SafetyStatus, CardKey> = {
  safe_home: 'card.safeHome',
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

export function CheckInForm() {
  const { settings, t, barangay } = useSettings()
  const defaultPlace = placeName(barangay)
  const savedName = useSyncExternalStore(noopSubscribe, readSavedName, () => '')
  const [typedName, setTypedName] = useState<string | null>(null)
  const [place, setPlace] = useState<string | null>(null)
  const [status, setStatus] = useState<SafetyStatus>('safe_home')
  const [battery, setBattery] = useState('')
  const [note, setNote] = useState('')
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
  const currentPlace = place ?? defaultPlace
  const clearError = (field: keyof CheckIn) => {
    if (!errors[field]) return
    setErrors((prev) => {
      const next = { ...prev }
      delete next[field]
      return next
    })
  }
  const messageError = (field: keyof CheckIn) => errors[field] && t(errors[field])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const trimmedBatt = battery.trim()
    const parsedBatt = trimmedBatt === '' ? undefined : Number(trimmedBatt)
    const candidate: CheckIn = {
      name: name.trim(),
      place: currentPlace.trim(),
      status,
      ...(parsedBatt !== undefined && { battery: parsedBatt }),
      ...(note.trim() && { note }),
      lang: settings.lang,
      at: Date.now(),
    }
    const found = validateCheckIn(candidate)
    setErrors(found)
    const first = (['name', 'place', 'battery', 'note'] as const).find((k) => found[k])
    if (first) return document.getElementById(`safe-${first}`)?.focus()
    saveName(candidate.name)
    setCreated(candidate)
    setFeedback(null)
    setShowLinkBox(false)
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
      <div className="mx-auto grid w-full max-w-2xl gap-4">
        <section className="overflow-hidden rounded-lg border border-line bg-card">
          <div className={`${help ? 'roof-help' : 'roof-safe'} px-4 pt-4 pb-3 text-white`}>
            <p className="label-xs">{manilaDateTime(liveCheckIn.at)}</p>
            <h2 className="title mt-1 text-2xl">{t(HEADLINE[liveCheckIn.status], { name: liveCheckIn.name })}</h2>
            <p className="mt-1 text-sm text-white/90">{liveCheckIn.place}</p>
          </div>
          <YeroEdge tone={help ? 'help' : 'safe'} />

          <div className="grid gap-4 p-4">
            {help && (
              <div className="rounded-md border border-alert-red/35 bg-alert-red/10 p-3">
                <p className="mb-2 text-sm font-bold">{t('card.noRescue')}</p>
                <a href="tel:911" className="btn btn-call w-full sm:w-auto">
                  <Phone size={18} aria-hidden="true" />
                  {t('call.911')}
                </a>
              </div>
            )}

            <div>
              <label htmlFor="safe-output" className="mb-1.5 block text-sm font-semibold">
                {t('safe.message')}
              </label>
              <textarea
                id="safe-output"
                ref={msgRef}
                readOnly
                rows={4}
                value={msg}
                onFocus={(e) => e.currentTarget.select()}
                className="field bg-bg py-2.5 font-medium"
              />
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <button type="button" className="btn btn-main" onClick={() => void copyText(msg, 'copied')}>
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

            <p role="status" aria-live="polite" className={feedback === 'copyFailed' ? 'error' : feedback ? 'text-sm font-semibold text-safe' : 'sr-only'}>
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

            {cardUrl && <Notice>
              <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <p className="font-semibold">{t('safe.linkWarning')}</p>
                <a href={cardUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 font-semibold underline underline-offset-4 sm:-my-2">
                  {t('safe.preview')}
                  <ExternalLink size={15} className="flex-none" aria-hidden="true" />
                </a>
              </div>
            </Notice>}

            <div className="flex justify-start border-t border-line pt-3">
              <button type="button" className="btn btn-outline" onClick={() => setCreated(null)}>
                <Pencil size={16} aria-hidden="true" />
                {t('safe.edit')}
              </button>
            </div>
          </div>
        </section>
      </div>
    )
  }

  return (
    <form aria-label={t('safe.title')} noValidate onSubmit={submit} className="card mx-auto grid w-full max-w-2xl gap-4">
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
            setPlace(e.target.value)
            clearError('place')
          }}
        />
      </Field>

      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold">{t('safe.status')}</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {SAFETY_STATUSES.map((s) => {
            const Icon = STATUS_ICON[s]
            const danger = s === 'need_assistance'
            return (
              <label
                key={s}
                className={`pick min-h-14 justify-start rounded-md px-3 py-2.5 text-sm sm:min-h-20 sm:flex-col sm:justify-center sm:text-center ${
                  danger ? 'has-[:checked]:border-alert-red has-[:checked]:bg-alert-red has-[:checked]:text-white' : ''
                }`}
              >
                <input type="radio" name="safe-status" checked={status === s} onChange={() => setStatus(s)} />
                <Icon size={20} className="flex-none" aria-hidden="true" />
                <span>{t(`safe.${s}`)}</span>
              </label>
            )
          })}
        </div>
      </fieldset>

      {status === 'need_assistance' && (
        <div className="rounded-md border border-alert-red/35 bg-alert-red/10 p-3">
          <p className="mb-2 text-sm font-bold">{t('card.noRescue')}</p>
          <a href="tel:911" className="btn btn-call w-full sm:w-auto">
            <Phone size={18} aria-hidden="true" />
            {t('call.911')}
          </a>
        </div>
      )}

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

      <button type="submit" className="btn btn-main w-full sm:w-auto sm:justify-self-start sm:px-6">
        {t('safe.create')}
      </button>
    </form>
  )
}
