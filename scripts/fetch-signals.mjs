/**
 * Fetches PAGASA's public CAP XML alert feed and Severe Weather Bulletin page,
 * extracts active Tropical Cyclone Wind Signals (TCWS 1-5), and writes a small
 * static JSON file for KaBahay.
 *
 * Safety rule: if PAGASA cannot be reached or parsed cleanly, `ok` is false so
 * KaBahay never falsely displays "No signal".
 */
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const CAP_FEED_URL = 'https://publicalert.pagasa.dost.gov.ph/feeds/'
const BULLETIN_PAGE_URL = 'https://www.pagasa.dost.gov.ph/tropical-cyclone/severe-weather-bulletin'
const USER_AGENT = 'KaBahay-PAGASA-Signals/1.0 (+https://github.com/kazutokei/kabahay)'

async function fetchText(url, timeoutMs = 15_000) {
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/xml,text/xml,text/html,*/*' },
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`)
  return res.text()
}

function decodeXml(s) {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim()
}

function tag(xml, name) {
  const m = new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'i').exec(xml)
  return m ? decodeXml(m[1]) : ''
}

function allTags(xml, name) {
  return [...xml.matchAll(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'gi'))].map((m) => decodeXml(m[1]))
}

/** Extract CAP alert entry links from PAGASA's Atom/RSS feed. */
export function parseCapFeedLinks(xml) {
  const entries = [...xml.matchAll(/<entry[\s\S]*?<\/entry>/gi)].map((m) => m[0])
  const links = []
  for (const entry of entries) {
    const title = tag(entry, 'title')
    const linkMatch = /<link[^>]+href="([^"]+)"/i.exec(entry)
    const href = linkMatch ? decodeXml(linkMatch[1]) : ''
    if (href && /tropical\s*cyclone|wind\s*signal|tcws|typhoon|storm/i.test(title + ' ' + href)) {
      links.push({ title, href })
    }
  }
  return links
}

/** Parse a single PAGASA CAP XML alert document into a structured bulletin if it carries TCWS. */
export function parseCapAlert(xml, fallbackUrl = BULLETIN_PAGE_URL) {
  const msgType = tag(xml, 'msgType').toLowerCase()
  if (msgType === 'cancel') return null
  const sent = tag(xml, 'sent')
  const infos = [...xml.matchAll(/<info[\s\S]*?<\/info>/gi)].map((m) => m[0])
  const signalsByLevel = new Map()
  let cyclone = ''
  let bulletinNumber = ''
  let sourceUrl = fallbackUrl

  for (const info of infos) {
    const event = tag(info, 'event')
    const headline = tag(info, 'headline')
    const description = tag(info, 'description')
    const web = tag(info, 'web')
    if (web && /^https?:\/\//i.test(web)) sourceUrl = web

    const combined = `${event} ${headline} ${description}`
    const sigMatch = /(?:tcws|wind\s*signal|signal)\s*(?:no\.?|#)?\s*([1-5])\b/i.exec(combined)
    if (!sigMatch) continue

    const level = Number(sigMatch[1])
    if (!cyclone) {
      const nameMatch = /(?:super\s+typhoon|typhoon|severe\s+tropical\s+storm|tropical\s+storm|tropical\s+depression)\s+["']?([A-Z][A-Za-z-]+)["']?/i.exec(combined)
      if (nameMatch) cyclone = nameMatch[0].replace(/["']/g, '').trim()
    }
    if (!bulletinNumber) {
      const numMatch = /tropical\s+cyclone\s+bulletin\s*#?\s*\d+[A-Z]?/i.exec(combined)
      if (numMatch) bulletinNumber = numMatch[0].trim()
    }

    const areas = allTags(info, 'areaDesc')
      .flatMap((a) => a.split(/[;,\n]+/))
      .map((a) => a.trim())
      .filter(Boolean)

    if (areas.length > 0) {
      const existing = signalsByLevel.get(level) ?? new Set()
      for (const a of areas) existing.add(a)
      signalsByLevel.set(level, existing)
    }
  }

  if (signalsByLevel.size === 0) return null
  const signals = [...signalsByLevel.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([level, set]) => ({ level, areas: [...set] }))

  return {
    cyclone: cyclone || 'Tropical Cyclone',
    bulletinNumber: bulletinNumber || 'PAGASA Tropical Cyclone Bulletin',
    issuedAt: sent || new Date().toISOString(),
    sourceUrl,
    signals,
  }
}

async function run() {
  const checkedAt = new Date().toISOString()
  const outPath = resolve(process.argv[2] || 'signals.json')

  try {
    const feedXml = await fetchText(CAP_FEED_URL)
    if (!/<feed\b|<rss\b/i.test(feedXml)) {
      throw new Error('Unexpected CAP feed format')
    }
    const entries = parseCapFeedLinks(feedXml).slice(0, 10)
    const bulletins = []

    for (const entry of entries) {
      const url = new URL(entry.href, CAP_FEED_URL).toString()
      const alertXml = await fetchText(url)
      const parsed = parseCapAlert(alertXml, BULLETIN_PAGE_URL)
      if (parsed) bulletins.push(parsed)
    }

    const payload = {
      ok: true,
      checkedAt,
      sourceUrl: BULLETIN_PAGE_URL,
      bulletins,
    }
    writeFileSync(outPath, JSON.stringify(payload, null, 2) + '\n', 'utf8')
    console.log(`Wrote ${outPath} (ok: true, bulletins: ${bulletins.length})`)
  } catch (err) {
    const payload = {
      ok: false,
      checkedAt,
      sourceUrl: BULLETIN_PAGE_URL,
      bulletins: [],
      error: err instanceof Error ? err.message : String(err),
    }
    writeFileSync(outPath, JSON.stringify(payload, null, 2) + '\n', 'utf8')
    console.warn(`Wrote ${outPath} (ok: false, error: ${payload.error})`)
  }
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('fetch-signals.mjs')) {
  void run()
}
