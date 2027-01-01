'use client'
import { Check, ChevronDown, Copy, ExternalLink, Lock, LocateFixed, QrCode, RefreshCw, ScanLine } from 'lucide-react'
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
  type CircleMember,
  type DurationHours,
  type IntervalMin,
} from '@/lib/circle'
import { formatInviteCode, formatInviteLink, parseCircleInvite, type CircleInvite } from '@/lib/circle-crypto'
import { useNow } from '@/lib/clock'
import { useConnection } from '@/lib/connection'
import { siteOrigin } from '@/lib/native'
import { useSettings } from '@/lib/settings'
import { ageText, manilaDateTime } from '@/lib/time'
import { whileOpen } from '@/lib/while-open'
import { CallFirst } from './CheckInForm'
import { Chips } from './Chips'
import { CircleHero, CirclePreview, CircleSky, memberAnchor } from './CircleHero'
import { Disclosure } from './Disclosure'
import { Neighbor } from './Drawings'
import { Field } from './Field'
import { InviteQr } from './InviteQr'
import { ScanInvite, type ScanProblem } from './ScanInvite'

const NAME_KEY = 'kabahay.name.v1'
const HOUR = 3_600_000
const STALE_MS = 2 * HOUR
/** After this long, a status is shown as old, and the person is asked if it is still right. */
const ASK_MS = 4 * HOUR
const RETRY_MS = 60_000
const PULL_MS = 5 * 60_000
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
  const [scanning, setScanning] = useState(false)
  const [camera, setCamera] = useState<ScanProblem>()
  const scanButton = useRef<HTMLButtonElement>(null)

  const join = (found: CircleInvite) => setCircle(joinCircleConfig(found.circleId, found.secretKey))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const parsed = parseCircleInvite(invite)
    if (parsed) return join(parsed)
    setWrong(true)
    document.getElementById('circle-invite')?.focus()
  }

  return (
    <section className="mx-auto grid w-full max-w-2xl gap-4">
      <CircleSky>
        <h2 className="title text-[1.75rem]">{t('circle.title')}</h2>
        <p className="mt-1.5 leading-snug">{t('circle.desc')}</p>
        <CirclePreview />
      </CircleSky>
      <div className="grid gap-3">
        <button type="button" className="btn btn-main w-full text-lg" onClick={() => setCircle(createCircleConfig())}>
          {t('circle.create')}
        </button>
      </div>

      <form onSubmit={submit} className="mt-2 grid gap-3">
        <h2 className="place">{t('circle.joinTitle')}</h2>
        {scanning ? (
          <ScanInvite
            onFound={join}
            onClose={(problem) => {
              setScanning(false)
              setCamera(problem)
              requestAnimationFrame(() => scanButton.current?.focus())
            }}
          />
        ) : (
          <button
            ref={scanButton}
            type="button"
            className="btn btn-outline w-full sm:w-auto sm:justify-self-start"
            onClick={() => {
              setCamera(undefined)
              setScanning(true)
            }}
          >
            <ScanLine size={18} aria-hidden="true" />
            {t('circle.scan')}
          </button>
        )}
        {camera && (
          <p role="alert" className="error">
            {t(`circle.${camera}`)}
          </p>
        )}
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
  const { t, place } = useSettings()
  const offline = useConnection().status === 'offline'
  const now = useNow()
  const { circleId, sharing } = circle

  const [name, setName] = useState(readSavedName)
  const [status, setStatus] = useState<SafetyStatus | null>(sharing ? circle.status : null)
  const [saidAt, setSaidAt] = useState(circle.statusAt)
  const [tried, setTried] = useState(false)
  const [options, setOptions] = useState(false)
  const [battery, setBattery] = useState<number>()
  const [busy, setBusy] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [problem, setProblem] = useState<Problem>(null)
  const [copied, setCopied] = useState<'yes' | 'blocked' | null>(null)
  const [showQr, setShowQr] = useState(false)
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
    if (offline) return
    // What went wrong with this person's own update stays on screen.
    const check = () => void pull().then((wrong) => setProblem((shown) => (shown === 'notSent' || shown === 'noGps' ? shown : wrong)))
    check()
    return whileOpen(check, PULL_MS)
  }, [offline, pull])

  const refresh = async () => {
    setRefreshing(true)
    setProblem(await pull())
    setRefreshing(false)
  }

  const send = async (how: SafetyStatus, statusAt: number) => {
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
      patchCircle(circleId, { status: how, statusAt, visibleUntil: at + Math.max(1, hours) * HOUR })
      const update = { name: name.trim(), status: how, place, ...coords, ...(battery !== undefined && { battery }), at, statusAt }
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
    patchCircle(circleId, { sharing: false, shareUntil: null, status: null, statusAt: null })
    setRemoving(true)
    const gone = await removeMine(circleId)
    setRemoving(false)
    return gone
  }

  /** The person has just told us this, so it counts as said now. */
  const say = (how: SafetyStatus) => {
    const at = Date.now()
    setSaidAt(at)
    void send(how, at)
  }

  const share = () => {
    setTried(true)
    if (!name.trim()) return document.getElementById('circle-name')?.focus()
    if (!status) return document.querySelector<HTMLElement>('input[name="circle-status"]')?.focus()
    run++
    patchCircle(circleId, { sharing: true, status, statusAt: Date.now(), shareUntil: circle.durationHours ? Date.now() + circle.durationHours * HOUR : null })
    say(status)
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
    if (busy || !status || !saidAt || document.visibilityState !== 'visible') return
    const due = Math.max((cfg.lastSentAt ?? 0) + effectiveIntervalMs(cfg.intervalMin, battery), lastTry.current + RETRY_MS)
    if (Date.now() >= due) void send(status, saidAt)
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
  const changed = sharing && status !== null && status !== circle.status
  const askAgain = sharing && status !== null && saidAt !== null && now - saidAt >= ASK_MS
  const urgent = (m: CircleMember) => Number(!m.isMe && m.status === 'need_assistance')
  const members = [...circle.cachedMembers].sort((a, b) => urgent(b) - urgent(a))
  const others = circle.cachedMembers.some((m) => !m.isMe)
  const nameError = tried && !name.trim()
  const durationText = (h: DurationHours) => (h ? t('circle.hours', { n: h }) : t('circle.untilStop'))

  return (
    <section className="mx-auto grid w-full max-w-2xl gap-4">
      <CircleHero members={members} now={now} quietAfter={ASK_MS} t={t} />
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

      <div className="grid gap-4">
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
          onChange={(how) => {
            setStatus(how)
            setSaidAt(Date.now())
          }}
          options={SAFETY_STATUSES.map((s) => ({ value: s, label: t(`safe.${s}`) }))}
        />
        {status === 'need_assistance' && <CallFirst t={t} />}
        {changed && !busy && (
          <p role="status" className={WARN}>
            {t('circle.notYet')}
          </p>
        )}
        {askAgain && (
          <div role="alert" className="grid gap-2 rounded-md border border-line p-3">
            <p className="font-semibold">{t('circle.still', { status: t(`safe.${status}`), age: ageText(t, saidAt, now) })}</p>
            <p className="text-sm text-muted">{t('circle.stillHelp')}</p>
            <button type="button" className="btn btn-outline w-full sm:w-auto sm:justify-self-start" disabled={busy} onClick={() => say(status)}>
              {t('circle.stillYes')}
            </button>
          </div>
        )}

        {battery !== undefined && battery < 20 && sharing && <p className={`text-sm ${WARN}`}>{t('circle.lowBatt')}</p>}
        {problem && (
          <p role="alert" className="error">
            {typeof problem === 'object' ? t('circle.rateLimited', { n: problem.wait }) : t(`circle.${problem}`)}
          </p>
        )}

        {sharing ? (
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-main flex-auto" disabled={busy || !status} onClick={() => status && say(status)}>
              <LocateFixed size={18} aria-hidden="true" />
              {busy ? t('app.loading') : t('circle.updateNow')}
            </button>
            <button type="button" className="btn btn-outline flex-auto" onClick={() => void stop()}>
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

        <div className="border-y border-line">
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

      <section aria-labelledby="circle-members-heading" className="mt-2 grid gap-3">
        <div className="place flex items-end justify-between gap-2">
          <h2 id="circle-members-heading">
            {t('circle.members')}
          </h2>
          <button type="button" className="link -my-2 flex-none gap-1.5 text-base" disabled={refreshing || offline} onClick={() => void refresh()}>
            <RefreshCw size={16} aria-hidden="true" />
            {refreshing ? t('app.loading') : t('circle.refresh')}
          </button>
        </div>
        {offline && <p className="text-sm text-muted">{t('circle.offlineNote')}</p>}
        {circle.cachedMembers.length === 0 && <p className="text-muted">{t('circle.empty')}</p>}
        {members.map((m) => {
          const age = ageText(t, m.at, now || m.at)
          const isStale = !m.isMe && (now || m.at) - m.at >= STALE_MS
          const hasPin = typeof m.lat === 'number' && typeof m.lng === 'number'
          return (
            <article
              key={m.memberId}
              id={memberAnchor(m.memberId)}
              tabIndex={-1}
              className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-3.5 border-b border-line pb-3 lite:block"
            >
              <span className="mt-1 h-11 w-14 rounded-md bg-navy p-1 lite:hidden">
                <Neighbor status={m.status ?? undefined} lit={!!m.status && (now || m.at) - (m.statusAt ?? m.at) < ASK_MS} />
              </span>
              <div className="grid gap-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="title min-w-0 text-lg wrap-anywhere">
                  {m.name} {m.isMe && <span className="font-body text-sm font-medium text-muted">({t('circle.you')})</span>}
                </h3>
                <span className={`tag ${m.status === 'need_assistance' ? 'bg-alert-red text-white' : 'bg-panel text-brand'}`}>{t(m.status ? `safe.${m.status}` : 'circle.noStatus')}</span>
              </div>
              {typeof m.statusAt === 'number' && (
                <p className={`tabular-nums ${now - m.statusAt >= ASK_MS ? WARN : ''}`}>{t('circle.said', { age: ageText(t, m.statusAt, now || m.statusAt) })}</p>
              )}
              <p className={`text-sm tabular-nums ${isStale ? WARN : 'text-muted'}`}>
                {t(isStale ? 'circle.stale' : hasPin ? 'circle.located' : 'circle.updated', { age })}
                </p>
              {m.battery !== undefined && <p className="text-sm text-muted tabular-nums">{t('msg.battery', { n: m.battery })}</p>}
              <p className="text-sm wrap-anywhere text-muted">
                {!hasPin && <>{t('circle.noLocation')} </>}
                {m.place && t('circle.area', { place: m.place })}
              </p>
              {hasPin && (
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
              </div>
            </article>
          )
        })}

        {others && (
          <div className="grid gap-1 text-sm text-muted">
            <p>{t('circle.watch')}</p>
            <p>{t('circle.weather', { place })}</p>
          </div>
        )}

        <div className="grid gap-2 sm:grid-cols-2">
          <button type="button" className="btn btn-card" aria-expanded={showQr} aria-controls={showQr ? 'circle-qr' : undefined} onClick={() => setShowQr(!showQr)}>
            <QrCode size={18} aria-hidden="true" />
            {t(showQr ? 'circle.hideQr' : 'circle.showQr')}
          </button>
          <button type="button" className="btn btn-card" onClick={() => void copyInvite()}>
            {copied === 'yes' ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
            {t('circle.invite')}
          </button>
        </div>
        {showQr && <InviteQr id="circle-qr" invite={invite} />}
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
