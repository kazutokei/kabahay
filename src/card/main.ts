import { decodeCheckIn, type CheckIn, type SafetyStatus } from '../lib/checkin-codec'
import { tc, type CardKey } from '../lib/i18n/card'
import type { Lang } from '../lib/i18n/core'
import { ageParts, ageText, manilaDateTime } from '../lib/time'

const HTML_LANG: Record<Lang, string> = { en: 'en', taglish: 'fil', bisaya: 'ceb' }
const HEADLINE: Record<SafetyStatus, CardKey> = {
  safe_home: 'card.safeHome',
  safe_elsewhere: 'card.safeAway',
  evacuation_center: 'card.evac',
  need_assistance: 'card.help',
}
const DAY = 24 * 3_600_000

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string) => {
  const node = document.createElement(tag)
  if (cls) node.className = cls
  if (text !== undefined) node.textContent = text
  return node
}

function row(label: string, value: string, valueId?: string) {
  const tr = el('div', 'row')
  tr.append(el('dt', 'k', label))
  const dd = el('dd', 'v', value)
  if (valueId) dd.id = valueId
  tr.append(dd)
  return tr
}

let timer: number | undefined

function renderCard(c: CheckIn) {
  const root = document.getElementById('app')!
  const help = c.status === 'need_assistance'
  document.documentElement.lang = HTML_LANG[c.lang]
  document.body.dataset.tone = help ? 'help' : 'safe'
  const t = (key: CardKey, params?: Record<string, string | number>) => tc(c.lang, key, params)

  const head = document.getElementById('headline')!
  head.textContent = t(HEADLINE[c.status], { name: c.name })

  const content = el('div', 'body')
  const warn = el('p', 'warn')
  content.append(warn)

  if (help) {
    const box = el('div', 'rescue')
    box.append(el('p', 'rescue-text', t('card.noRescue')))
    const call = el('a', 'call', t('call.911'))
    call.href = 'tel:911'
    box.append(call)
    content.append(box)
  }

  const dl = el('dl', 'rows')
  dl.append(row(t('card.where'), c.place))
  if (typeof c.lat === 'number' && typeof c.lng === 'number') {
    const tr = el('div', 'row')
    tr.append(el('dt', 'k', t('card.pin')))
    const dd = el('dd', 'v')
    const link = el('a', undefined, `${t('card.openMap')} (${c.lat.toFixed(4)}, ${c.lng.toFixed(4)})`)
    link.href = `https://www.openstreetmap.org/?mlat=${c.lat}&mlon=${c.lng}#map=16/${c.lat}/${c.lng}`
    link.target = '_blank'
    link.rel = 'noreferrer'
    dd.append(link)
    tr.append(dd)
    dl.append(tr)
  }
  const sentValue = () => `${manilaDateTime(c.at)} (${ageText(t, c.at, Date.now())})`
  dl.append(row(t('card.sent'), sentValue(), 'sent-value'))
  if (c.battery !== undefined) dl.append(row(t('card.battery'), `${c.battery}%`))
  if (c.note) dl.append(row(t('card.note'), c.note))
  content.append(dl)

  root.replaceChildren(content)
  const update = () => {
    const now = Date.now()
    const ahead = ageParts(c.at, now).unit === 'ahead'
    warn.hidden = !ahead && now - c.at < DAY
    warn.textContent = warn.hidden ? '' : t(ahead ? 'card.clock' : 'card.old')
    document.getElementById('sent-value')!.textContent = sentValue()
  }
  update()

  if (timer) clearInterval(timer)
  timer = window.setInterval(update, 60_000)
}

function renderBroken() {
  if (timer) clearInterval(timer)
  document.documentElement.lang = 'en'
  document.body.dataset.tone = 'broken'
  document.getElementById('headline')!.textContent = tc('en', 'card.broken')
  const content = el('div', 'body')
  content.append(el('p', 'muted', tc('en', 'card.brokenHelp')))
  document.getElementById('app')!.replaceChildren(content)
}

function run() {
  const data = decodeCheckIn(location.hash)
  if (data) renderCard(data)
  else renderBroken()
}

window.addEventListener('hashchange', run)
run()
