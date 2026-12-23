const CACHE_NAME = '50on-pwa-v27';
const CORE_ASSETS = [
  './',
  './index.html',
  './base.css',
  './chart.css',
  './modal.css',
  './data.js',
  './media.js',
  './trace.js',
  './words.js',
  './card-nav.js',
  './card.js',
  './quiz.js',
  './pdf.js',
  './app.js',
  './manifest.json',
  './icon.svg',
  '../fonts/kleeone-400.woff2',
  '../fonts/kleeone-600.woff2',
  '../fonts/UDDigiKyokashoN-R.ttc',
  '../fonts/UDDigiKyokashoN-B.ttc'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith('http')) return;
  e.respondWith(
    caches.match(e.request).then(cached => {
      const networkFetch = fetch(e.request).then(res => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(e.request, clone));
        }
        return res;
      }).catch(() => cached);
      return cached || networkFetch;
    })
  );
});
