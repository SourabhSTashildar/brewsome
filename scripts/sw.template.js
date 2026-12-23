// Written at build time with the list of files to keep, so the whole site works offline.
const VERSION = 'brewsome-__HASH__'
const FILES = __FILES__

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))))
})

// A new version waits until every open tab is closed, so nobody loses a page halfway through a brew.
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('brewsome-') && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return
  if (request.mode === 'navigate') {
    // Fresh page when online; the kept one if the network is slow or gone.
    const kept = () => caches.match('./', { ignoreSearch: true, ignoreVary: true })
    const fresh = fetch(request)
    const slow = new Promise((done) => setTimeout(done, 2500)).then(kept)
    e.respondWith(Promise.race([fresh, slow.then((r) => r || fresh)]).catch(async () => (await kept()) || Response.error()))
    return
  }
  e.respondWith(caches.match(request, { ignoreVary: true }).then((hit) => hit || fetch(request)))
})
