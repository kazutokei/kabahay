'use client'
import { Check, ChevronDown, Copy, ExternalLink, Lock, LocateFixed, RefreshCw, Users } from 'lucide-react'
import { useCallback, useEffect, useEffectEvent, useRef, useState, type FormEvent } from 'react'
import { CHECKIN_LIMITS, SAFETY_STATUSES, type SafetyStatus } from '@/lib/checkin'
import {
  CIRCLE_API,
  DURATION_OPTIONS,
  INTERVAL_OPTIONS,
  MAX_HOURS,
  createCircleConfig,
  deleteMemberPing,
  effectiveIntervalMs,
  fetchCircleMembers,
  getCircle,
  joinCircleConfig,
  patchCircle,
  pushMemberPing,
  setCircle,
  useCircle,
  type CircleConfig,
  type DurationHours,
  type IntervalMin,
} from '@/lib/circle'
import { formatInviteCode, formatInviteLink, parseCircleInvite, type CircleInvite } from '@/lib/circle-crypto'
import { useNow } from '@/lib/clock'
import { useConnection } from '@/lib/connection'
import { siteOrigin } from '@/lib/native'
import { placeName } from '@/lib/places'
import { useSettings } from '@/lib/settings'
import { ageText, manilaDateTime } from '@/lib/time'
import { CallFirst } from './CheckInForm'
import { Chips } from './Chips'
import { Disclosure } from './Disclosure'
import { Field } from './Field'

const NAME_KEY = 'silong.name.v1'
const HOUR = 3_600_000
const STALE_MS = 2 * HOUR
const RETRY_MS = 60_000
const WARN = 'font-semibold text-[#9a4a00] dark:text-[#fdba74]'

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

const locate = () =>
  new Promise<{ lat: number; lng: number; accuracy: number } | null>((resolve) => {
    if (!navigator.geolocation) return resolve(null)
    navigator.geolocation.getCurrentPosition(
      ({ coords: c }) => resolve({ lat: c.latitude, lng: c.longitude, accuracy: Math.round(c.accuracy) }),
      () => resolve(null),
      { enableHighAccuracy: false, timeout: 12_000, maximumAge: 180_000 },
    )
  })

// Kept outside the component, so switching tabs in the middle of an update cannot undo a "stop".
/** Goes up whenever sharing starts or stops. An update from an earlier run is dropped. */
let run = 0
let queue: Promise<unknown> = Promise.resolve()
/** The relay must see updates and removals in the order they were asked for. */
function inOrder<T>(job: () => Promise<T>): Promise<T> {
  const next = queue.then(job)
  queue = next.catch(() => {})
  return next
}

/** Takes this person's last update off the relay. True when it is certainly gone. */
function removeMine(circleId: string): Promise<boolean> {
  return inOrder(async () => {
    const cfg = getCircle()
    if (cfg?.circleId !== circleId || !cfg.visibleUntil) return true
    const gone = (await deleteMemberPing(cfg)) || cfg.visibleUntil <= Date.now()
    if (gone) patchCircle(circleId, { visibleUntil: null, cachedMembers: cfg.cachedMembers.filter((m) => !m.isMe) })
    return gone
  })
}

type Problem = 'notSent' | 'noGps' | 'refreshFailed' | { wait: number } | null

interface Props {
  /** An invite to a different circle, opened while already in one. */
  otherInvite: CircleInvite | null
  onInviteDone(): void
}

export function FamilyCircle({ otherInvite, onInviteDone }: Props) {
  const circle = useCircle()
  return circle ? <Circle key={circle.circleId} circle={circle} otherInvite={otherInvite} onInviteDone={onInviteDone} /> : <Start />
}

function Start() {
  const { t } = useSettings()
  const [invite, setInvite] = useState('')
  const [wrong, setWrong] = useState(false)

  const join = (e: FormEvent) => {
    e.preventDefault()
    const parsed = parseCircleInvite(invite)
    if (parsed) return setCircle(joinCircleConfig(parsed.circleId, parsed.secretKey))
    setWrong(true)
    document.getElementById('circle-invite')?.focus()
  }

  return (
    <section className="mx-auto grid w-full max-w-2xl gap-4">
      <div className="card grid gap-3">
        <div className="flex items-center gap-2">
          <Users size={20} className="flex-none text-brand" aria-hidden="true" />
          <h2 className="h2">{t('circle.title')}</h2>
        </div>
        <p className="text-muted">{t('circle.desc')}</p>
        <button type="button" className="btn btn-main w-full sm:w-auto" onClick={() => setCircle(createCircleConfig())}>
          {t('circle.create')}
        </button>
      </div>

      <form onSubmit={join} className="card grid gap-3">
        <h2 className="h2">{t('circle.joinTitle')}</h2>
        <Field id="circle-invite" label={t('circle.joinLabel')} error={wrong ? t('circle.joinError') : undefined}>
          <input
            id="circle-invite"
            className="field"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={wrong}
            aria-describedby="circle-invite-error"
            value={invite}
            onChange={(e) => {
              setInvite(e.target.value)
              setWrong(false)
            }}
          />
        </Field>
        <button type="submit" className="btn btn-outline w-full sm:w-auto">
          {t('circle.joinButton')}
        </button>
      </form>
    </section>
  )
}

function Circle({ circle, otherInvite, onInviteDone }: Props & { circle: CircleConfig }) {
  const { t, barangay } = useSettings()
  const offline = useConnection().status === 'offline'
  const now = useNow()
  const { circleId, sharing } = circle

  const [name, setName] = useState(readSavedName)
  const [status, setStatus] = useState<SafetyStatus | null>(sharing ? circle.status : null)
  const [tried, setTried] = useState(false)
  const [options, setOptions] = useState(false)
  const [battery, setBattery] = useState<number>()
  const [busy, setBusy] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [problem, setProblem] = useState<Problem>(null)
  const [copied, setCopied] = useState<'yes' | 'blocked' | null>(null)
  const linkRef = useRef<HTMLInputElement>(null)
  const lastTry = useRef(0)

  useEffect(() => {
    let active = true
    ;(navigator as NavigatorWithBattery)
      .getBattery?.()
      .then((b) => active && setBattery(Math.round(b.level * 100)))
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  /** Gets everyone's latest update. Answers with what went wrong, if anything did. */
  const pull = useCallback(async (): Promise<Problem> => {
    const cfg = getCircle()
    if (cfg?.circleId !== circleId) return null
    const res = await fetchCircleMembers(cfg)
    if (!res.ok) return res.rateLimited ? { wait: res.retryAfterSec ?? 30 } : 'refreshFailed'
    patchCircle(circleId, { cachedMembers: res.data })
    return null
  }, [circleId])

  useEffect(() => {
    if (!offline) void pull().then((wrong) => wrong && setProblem((shown) => shown ?? wrong))
  }, [offline, pull])

  const refresh = async () => {
    setRefreshing(true)
    setProblem(await pull())
    setRefreshing(false)
  }

  const send = async (how: SafetyStatus) => {
    const mine = run
    lastTry.current = Date.now()
    setBusy(true)
    setProblem(null)
    const coords = await locate()
    const res = await inOrder(async () => {
      const cfg = getCircle()
      // They stopped sharing or left while the phone was looking for its location.
      if (mine !== run || cfg?.circleId !== circleId || !cfg.sharing) return null
      const at = Date.now()
      const hours = cfg.shareUntil ? (cfg.shareUntil - at) / HOUR : MAX_HOURS
      if (hours <= 0) return null
      patchCircle(circleId, { status: how, visibleUntil: at + Math.max(1, hours) * HOUR })
      const update = { name: name.trim(), status: how, place: placeName(barangay), ...coords, ...(battery !== undefined && { battery }), at }
      const reply = await pushMemberPing(cfg, update, hours)
      if (reply.ok) patchCircle(circleId, { lastSentAt: at })
      else if (!reply.unsure) patchCircle(circleId, { visibleUntil: cfg.visibleUntil })
      return reply
    })
    if (mine !== run) return
    setBusy(false)
    if (!res) return
    if (!res.ok) return setProblem(res.rateLimited ? { wait: res.retryAfterSec ?? 30 } : 'notSent')
    const wrong = await pull()
    if (mine === run) setProblem(coords ? wrong : 'noGps')
  }

  const stop = async () => {
    run++
    setBusy(false)
    setProblem(null)
    setStatus(null)
    setTried(false)
    patchCircle(circleId, { sharing: false, shareUntil: null, status: null })
    setRemoving(true)
    const gone = await removeMine(circleId)
    setRemoving(false)
    return gone
  }

  const share = () => {
    setTried(true)
    if (!name.trim()) return document.getElementById('circle-name')?.focus()
    if (!status) return document.querySelector<HTMLElement>('input[name="circle-status"]')?.focus()
    run++
    patchCircle(circleId, { sharing: true, status, shareUntil: circle.durationHours ? Date.now() + circle.durationHours * HOUR : null })
    void send(status)
  }

  const leave = async (next: CircleConfig | null) => {
    if (!(await stop())) return setLeaving(false)
    setCircle(next)
    onInviteDone()
  }

  /** Checked often, so an update missed while the screen was off goes out as soon as it is back. */
  const keepSharing = useEffectEvent(() => {
    const cfg = getCircle()
    if (!cfg?.sharing) return
    if (cfg.shareUntil && Date.now() >= cfg.shareUntil) return void stop()
    if (busy || !status || document.visibilityState !== 'visible') return
    const due = Math.max((cfg.lastSentAt ?? 0) + effectiveIntervalMs(cfg.intervalMin, battery), lastTry.current + RETRY_MS)
    if (Date.now() >= due) void send(status)
  })
  useEffect(() => {
    if (!sharing) return
    const check = () => keepSharing()
    const timer = setInterval(check, 15_000)
    document.addEventListener('visibilitychange', check)
    check()
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [sharing])

  const origin = siteOrigin()
  const invite = origin ? formatInviteLink(origin, circleId, circle.secretKey) : formatInviteCode(circleId, circle.secretKey)
  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(invite)
      setCopied('yes')
    } catch {
      setCopied('blocked')
      requestAnimationFrame(() => linkRef.current?.select())
    }
  }

  const stillThere = !sharing && !removing && circle.visibleUntil !== null && circle.visibleUntil > now
  const nameError = tried && !name.trim()
  const durationText = (h: DurationHours) => (h ? t('circle.hours', { n: h }) : t('circle.untilStop'))

  return (
    <section className="mx-auto grid w-full max-w-2xl gap-4">
      {otherInvite && (
        <div role="alert" className="card grid gap-3">
          <p>{t('circle.otherInvite')}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-outline" onClick={onInviteDone}>
              {t('circle.stay')}
            </button>
            <button type="button" className="btn" disabled={removing} onClick={() => void leave(joinCircleConfig(otherInvite.circleId, otherInvite.secretKey))}>
              {t('circle.switch')}
            </button>
          </div>
        </div>
      )}
      {stillThere && (
        <div role="alert" className="card grid gap-3">
          <p className={WARN}>{t('circle.stillThere')}</p>
          <button type="button" className="btn w-full sm:w-auto sm:justify-self-start" onClick={() => void stop()}>
            {t('circle.removeNow')}
          </button>
        </div>
      )}

      <div className="card grid gap-4">
        {sharing ? (
          <p role="status" className="flex items-center gap-2 font-semibold">
            <LocateFixed size={18} className="flex-none text-brand" aria-hidden="true" />
            {circle.shareUntil ? t('circle.sharingUntil', { time: manilaDateTime(circle.shareUntil) }) : t('circle.sharingOn')}
          </p>
        ) : (
          <Field id="circle-name" label={t('safe.name')} error={nameError ? t('circle.needName') : undefined}>
            <input
              id="circle-name"
              className="field"
              maxLength={CHECKIN_LIMITS.name}
              autoComplete="name"
              aria-invalid={nameError}
              aria-describedby="circle-name-error"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                saveName(e.target.value)
              }}
            />
          </Field>
        )}

        <Chips<SafetyStatus>
          name="circle-status"
          legend={t('safe.status')}
          value={status}
          error={tried && !status ? t('safe.chooseError') : undefined}
          onChange={setStatus}
          options={SAFETY_STATUSES.map((s) => ({ value: s, label: t(`safe.${s}`) }))}
        />
        {status === 'need_assistance' && <CallFirst t={t} />}

        {battery !== undefined && battery < 20 && sharing && <p className={`text-sm ${WARN}`}>{t('circle.lowBatt')}</p>}
        {problem && (
          <p role="alert" className="error">
            {typeof problem === 'object' ? t('circle.rateLimited', { n: problem.wait }) : t(`circle.${problem}`)}
          </p>
        )}

        {sharing ? (
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-main flex-1" disabled={busy || !status} onClick={() => status && void send(status)}>
              <LocateFixed size={18} aria-hidden="true" />
              {busy ? t('app.loading') : t('circle.updateNow')}
            </button>
            <button type="button" className="btn btn-outline flex-1" onClick={() => void stop()}>
              {t('circle.stop')}
            </button>
          </div>
        ) : (
          <button type="button" className="btn btn-main text-lg" disabled={removing} onClick={share}>
            <LocateFixed size={18} aria-hidden="true" />
            {t('circle.share')}
          </button>
        )}
        <p className="-mt-1 text-sm text-muted">{t('circle.shareHelp')}</p>

        <div className="-mb-4 border-t border-line">
          <button
            type="button"
            aria-expanded={options}
            aria-controls="circle-options"
            onClick={() => setOptions(!options)}
            className="flex min-h-12 w-full items-center gap-2 text-left font-semibold"
          >
            {t('circle.options')}
            {!options && (
              <span className="text-sm font-normal text-muted">
                {t('circle.everyMin', { n: circle.intervalMin })}, {durationText(circle.durationHours)}
              </span>
            )}
            <ChevronDown size={18} className={`ml-auto flex-none text-muted transition-transform duration-200 ${options ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
          <Disclosure id="circle-options" open={options} className="grid gap-3 pb-4 sm:grid-cols-2">
            <Chips<string>
              name="circle-interval"
              legend={t('circle.interval')}
              value={String(circle.intervalMin)}
              onChange={(v) => patchCircle(circleId, { intervalMin: Number(v) as IntervalMin })}
              options={INTERVAL_OPTIONS.map((n) => ({ value: String(n), label: t('circle.everyMin', { n }) }))}
            />
            <Chips<string>
              name="circle-duration"
              legend={t('circle.duration')}
              value={String(circle.durationHours)}
              onChange={(v) => {
                const durationHours = Number(v) as DurationHours
                patchCircle(circleId, { durationHours, shareUntil: sharing && durationHours ? Date.now() + durationHours * HOUR : null })
              }}
              options={DURATION_OPTIONS.map((h) => ({ value: String(h), label: durationText(h) }))}
            />
          </Disclosure>
        </div>
      </div>

      <section aria-labelledby="circle-members-heading" className="grid gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="circle-members-heading" className="h2">
            {t('circle.members')}
          </h2>
          <button type="button" className="link flex-none gap-1.5" disabled={refreshing || offline} onClick={() => void refresh()}>
            <RefreshCw size={16} aria-hidden="true" />
            {refreshing ? t('app.loading') : t('circle.refresh')}
          </button>
        </div>
        {offline && <p className="text-sm text-muted">{t('circle.offlineNote')}</p>}
        {circle.cachedMembers.length === 0 && <p className="text-muted">{t('circle.empty')}</p>}
        {circle.cachedMembers.map((m) => {
          const age = ageText(t, m.at, now || m.at)
          const isStale = (now || m.at) - m.at >= STALE_MS
          return (
            <article key={m.memberId} className="card grid gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="title min-w-0 text-lg wrap-anywhere">
                  {m.name} {m.isMe && <span className="font-body text-sm font-medium text-muted">({t('circle.you')})</span>}
                </h3>
                <span className={`tag ${m.status === 'need_assistance' ? 'bg-alert-red text-white' : 'bg-panel text-brand'}`}>{t(`safe.${m.status}`)}</span>
              </div>
              <p className="text-sm wrap-anywhere">{m.place}</p>
              <p className={`text-sm tabular-nums ${isStale ? WARN : 'text-muted'}`}>
                {t(isStale ? 'circle.stale' : 'circle.updated', { age })}
                {m.battery !== undefined && <> &middot; {t('msg.battery', { n: m.battery })}</>}
              </p>
              {typeof m.lat === 'number' && typeof m.lng === 'number' && (
                <a
                  href={`https://www.openstreetmap.org/?mlat=${m.lat}&mlon=${m.lng}#map=16/${m.lat}/${m.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="link -mb-2 gap-1.5 justify-self-start"
                >
                  {t('circle.openMap')}
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              )}
            </article>
          )
        })}

        <button type="button" className="btn btn-card" onClick={() => void copyInvite()}>
          {copied === 'yes' ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
          {t('circle.invite')}
        </button>
        <p role="status" className={copied === 'blocked' ? 'error' : copied ? 'font-semibold text-[#14754a] dark:text-[#6ee7b7]' : 'sr-only'}>
          {copied && t(copied === 'yes' ? 'circle.inviteCopied' : 'safe.copyFailed')}
        </p>
        {copied === 'blocked' && (
          <input ref={linkRef} readOnly aria-label={t('circle.joinLabel')} value={invite} onFocus={(e) => e.currentTarget.select()} className="field text-sm" />
        )}
      </section>

      <div className="border-t border-line pt-3">
        <p className="flex items-center gap-2 text-sm text-muted">
          <Lock size={16} className="flex-none" aria-hidden="true" />
          {t(CIRCLE_API ? 'circle.encrypted' : 'circle.localMode')}
        </p>
        {leaving ? (
          <div role="alert" className="mt-2 rounded-md border border-line p-3">
            <p>{t('circle.leaveAsk')}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn btn-outline" onClick={() => setLeaving(false)}>
                {t('report.cancel')}
              </button>
              <button type="button" className="btn bg-alert-red text-white" disabled={removing} onClick={() => void leave(null)}>
                {t('circle.leaveYes')}
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="link" onClick={() => setLeaving(true)}>
            {t('circle.leave')}
          </button>
        )}
      </div>
    </section>
  )
}
