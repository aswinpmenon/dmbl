// The app shell is stored whole per version; pictures and films are kept across versions.
const SHELL = 'dmbl-shell-0cf82a436066'
const IMAGES = 'dmbl-media-3'
const FILES = ["assets/index-CMRL--jX.css","assets/index-b2loAAwO.js","fonts/DMBLMono-Medium.woff2","fonts/DMBLMono-Regular.woff2","fonts/DMBLSans-Light.woff2","fonts/DMBLSans-Medium.woff2","fonts/DMBLSans-Regular.woff2","fonts/DMBLSans-SemiBold.woff2","icon-180.png","icon-192.png","icon-512.png","icon-maskable.png","index.html","manifest.webmanifest"]

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  // dmbl-img-* held the old photos. A page from before the redesign may still be open, so the new page clears it instead.
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('dmbl-') && k !== SHELL && k !== IMAGES && !k.startsWith('dmbl-img-')).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()))
})

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return
  if (e.request.mode === 'navigate') {
    e.respondWith(caches.open(SHELL).then((c) => c.match('index.html')).then((r) => r ?? fetch(e.request)))
  } else if (url.pathname.match(/\/(body|clip)\//)) {
    e.respondWith(caches.open(IMAGES).then(async (c) => {
      const hit = await c.match(e.request.url)
      if (hit) return hit
      const res = await fetch(e.request)
      if (res.ok) e.waitUntil(c.put(e.request.url, res.clone()))
      return res
    }))
  } else {
    e.respondWith(caches.match(e.request).then((r) => r ?? fetch(e.request)))
  }
})
