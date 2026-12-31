/* KaBahay service worker. scripts/build-sw.mjs fills in VERSION and FILES. */
const VERSION = '__VERSION__'
const BASE = '__BASE__'
const FILES = __FILES__
const CACHE = `kabahay-${VERSION}`

// Download everything the app needs. If one file fails, the install fails and is retried later.
// It then waits: a new version takes over when a page says it is safe, or once every page is closed. Never mid-form.
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((url) => new Request(url, { cache: 'no-cache' })))))
})

// Another open page could be in the middle of a form, so this only happens when one page is open.
self.addEventListener('message', (event) => {
  if (event.data !== 'take-over') return
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((pages) => (pages.length <= 1 ? self.skipWaiting() : undefined)))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('kabahay-') && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  // Weather, map tiles and the connection check always go to the network.
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname === `${BASE}/ping.txt`) return
  event.respondWith(answer(request, url))
})

async function answer(request, url) {
  const cache = await caches.open(CACHE)
  // Next.js adds ?_rsc=... to route files, so ignore the query.
  const saved = await cache.match(url.pathname, { ignoreSearch: true })
  if (saved) return saved
  try {
    const reply = await fetch(request)
    // Map code is kept only once it is really used.
    if (reply.ok && url.pathname.startsWith(`${BASE}/_next/static/`)) await cache.put(url.pathname, reply.clone()).catch(() => {}) // a full phone must not lose a good download
    return reply
  } catch (error) {
    if (request.mode === 'navigate') return (await cache.match(`${BASE}/`)) ?? Promise.reject(error)
    throw error
  }
}
