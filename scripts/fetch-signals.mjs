/**
 * Reads the storm signals from PAGASA's own Tropical Cyclone Bulletin page and writes a small JSON file for KaBahay.
 *
 * Safety rule: "no signal" is written only when PAGASA says so in words. If the page cannot be reached, or anything
 * on it is not understood, `ok` is false and the app sends people to PAGASA instead.
 *
 * PAGASA's CAP alert feed is not used: it can go weeks without any wind signal entry, so silence there proves nothing.
 */
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const BULLETIN_PAGE_URL = 'https://www.pagasa.dost.gov.ph/tropical-cyclone/severe-weather-bulletin'
const USER_AGENT = 'KaBahay-PAGASA-Signals/1.0 (+https://github.com/kazutokei/kabahay)'
const HOUR = 3_600_000
/** PAGASA issues a bulletin at least every 12 hours while a storm is active. */
const MAX_BULLETIN_AGE = 24 * HOUR
/** "northern and central portions" is one area, not two. */
const DIRECTION = /\b(?:central|(?:north|south|east|west)(?:east|west)?(?:ern)?)$/i
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']

async function fetchText(url, tries = 3) {
  for (let left = tries - 1; ; left--) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' }, signal: AbortSignal.timeout(20_000) })
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`)
      return await res.text()
    } catch (err) {
      if (left <= 0) throw err
      await new Promise((done) => setTimeout(done, 5_000))
    }
  }
}

const decode = (s) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
const text = (html) => decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()

/**
 * @param {string} line
 * @returns {string[]}
 * "Batanes, Isabela, and the northern and central portions of Aurora (Dilasag, Casiguran)" becomes three areas.
 * Town lists stay with their province.
 */
export function splitAreas(line) {
  const areas = []
  let depth = 0
  let area = ''
  for (const part of line.split(/([(),;]|\s+and\s+)/)) {
    if (part === '(') depth++
    if (part === ')') depth--
    if (depth < 0) throw new Error(`Unbalanced brackets: ${line}`)
    const joins = /^\s+and\s+$/.test(part) && DIRECTION.test(area)
    if (depth === 0 && !joins && /^(?:[,;]|\s+and\s+)$/.test(part)) {
      areas.push(area)
      area = ''
    } else area += part
  }
  if (depth !== 0) throw new Error(`Unbalanced brackets: ${line}`)
  areas.push(area)
  return areas.map((a) => a.replace(/^\s*and\s+/i, '').replace(/\s+/g, ' ').trim()).filter((a) => a && !/^[-–.]+$/.test(a))
}

function parseIssued(panel, now) {
  const m = /Issued at\s+(\d{1,2}):(\d{2})\s*(am|pm),?\s+(\d{1,2})\s+([a-z]+)\s+(\d{4})/i.exec(text(panel))
  const month = m ? MONTHS.indexOf(m[5].toLowerCase()) : -1
  if (month < 0) throw new Error('No readable issue time')
  const hour = (Number(m[1]) % 12) + (m[3].toLowerCase() === 'pm' ? 12 : 0)
  const issued = Date.UTC(Number(m[6]), month, Number(m[4]), hour - 8, Number(m[2])) // Philippine time is UTC+8
  if (now - issued > MAX_BULLETIN_AGE || issued - now > HOUR) throw new Error(`Bulletin time is not current: ${new Date(issued).toISOString()}`)
  return new Date(issued).toISOString()
}

function parseSignals(panel) {
  const sections = panel.split(/<th[^>]*class="signalno(?=\d)/i).slice(1)
  const headings = panel.match(/Tropical Cyclone Wind Signal no\b/gi)?.length ?? 0
  if (headings !== sections.length) throw new Error(`Found ${headings} signal headings but could read ${sections.length}`)
  if (sections.length === 0) {
    if (/\bNo (?:Tropical Cyclone )?Wind Signals? (?:is|are|currently|hoisted|raised)\b/i.test(text(panel))) return []
    throw new Error('No signals listed, and PAGASA does not say there are none')
  }
  return sections
    .map((section) => {
      const level = Number(section[0])
      const picture = /tcws(\d)\.png/i.exec(section)?.[1]
      if (level < 1 || level > 5 || (picture && Number(picture) !== level)) throw new Error(`Unclear signal number: ${level}, picture ${picture}`)
      const cell = /Affected Areas\s*<\/strong>\s*<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>/i.exec(section)?.[1]
      if (!cell) throw new Error(`No affected areas for signal ${level}`)
      const areas = cell
        .replace(/<strong>\s*(?:Luzon|Visayas|Mindanao)\s*<\/strong>/gi, '')
        .split(/<\/?(?:li|ul)[^>]*>/i)
        .flatMap((line) => splitAreas(text(line)))
      if (areas.length === 0) throw new Error(`No affected areas for signal ${level}`)
      return { level, areas }
    })
    .sort((a, b) => b.level - a.level)
}

/**
 * Every active storm on PAGASA's bulletin page. Throws when the page is not fully understood.
 * @param {string} html
 * @returns {{ cyclone: string, bulletinNumber: string, issuedAt: string, sourceUrl: string, signals: { level: number, areas: string[] }[] }[]}
 */
export function parseBulletinPage(html, now = Date.now()) {
  const start = html.indexOf('tropical-cyclone-weather-bulletin-page')
  if (start < 0) throw new Error('Not the bulletin page')
  const body = html.slice(start).replace(/<!--[\s\S]*?-->/g, '')
  const panels = body.split(/<div[^>]*role="tabpanel"[^>]*>/i).slice(1)
  if (panels.length === 0) {
    if (/No Active Tropical Cyclone within the Philippine Area of Responsibility/i.test(text(body)) && !/signalno/i.test(body)) return []
    throw new Error('No bulletin, and PAGASA does not say there is no active cyclone')
  }
  const tabs = [...body.matchAll(/<a\b([^>]*href="#tcwb-\d+"[^>]*)>([\s\S]*?)<\/a>/gi)]
  if (tabs.length !== panels.length) throw new Error(`${tabs.length} storm tabs but ${panels.length} bulletins`)
  return panels.map((panel, i) => {
    const cyclone = text(tabs[i][2]).replace(/["“”]/g, '')
    const bulletinNumber = decode(/data-header="([^"]+)"/i.exec(tabs[i][1])?.[1] ?? '').trim()
    if (!cyclone || !bulletinNumber) throw new Error('Storm name or bulletin number is missing')
    return { cyclone, bulletinNumber, issuedAt: parseIssued(panel, now), sourceUrl: BULLETIN_PAGE_URL, signals: parseSignals(panel) }
  })
}

async function run(outPath) {
  let result
  try {
    result = { ok: true, bulletins: parseBulletinPage(await fetchText(BULLETIN_PAGE_URL)) }
  } catch (err) {
    result = { ok: false, bulletins: [], error: err instanceof Error ? err.message : String(err) }
    // Shows as a warning on the workflow run.
    console.warn(`::warning::PAGASA signals could not be verified: ${result.error}`)
  }
  const { ok, ...rest } = result
  writeFileSync(outPath, JSON.stringify({ ok, checkedAt: new Date().toISOString(), sourceUrl: BULLETIN_PAGE_URL, ...rest }, null, 2) + '\n', 'utf8')
  console.log(`Wrote ${outPath} (ok: ${ok}, storms: ${rest.bulletins.length})`)
}

if (process.argv[1]?.endsWith('fetch-signals.mjs')) await run(resolve(process.argv[2] ?? 'signals.json'))
