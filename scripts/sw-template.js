/* Silong service worker. scripts/build-sw.mjs fills in VERSION and FILES. */
const VERSION = '__VERSION__'
const FILES = __FILES__
const CACHE = `silong-${VERSION}`

// Download everything the app needs. If one file fails, the install fails and is retried later.
// There is no skipWaiting(): a new version takes over on the next launch, never mid-form.
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((url) => new Request(url, { cache: 'no-cache' })))))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('silong-') && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  // Weather, map tiles and the connection check always go to the network.
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname === '/ping.txt') return
  event.respondWith(answer(request, url))
})

async function answer(request, url) {
  const cache = await caches.open(CACHE)
  // Next.js adds ?_rsc=... to route files, so ignore the query.
  const saved = await cache.match(url.pathname, { ignoreSearch: true })
  if (saved) return saved
  try {
    const reply = await fetch(request)
    // The brand font and map code are kept only once they are really used.
    if (reply.ok && /^\/(_next\/static|fonts)\//.test(url.pathname)) await cache.put(url.pathname, reply.clone()).catch(() => {}) // a full phone must not lose a good download
    return reply
  } catch (error) {
    if (request.mode === 'navigate') return (await cache.match('/')) ?? Promise.reject(error)
    throw error
  }
}
