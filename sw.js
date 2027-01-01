const CACHE_NAME = 'haryana-cet-pro-v6';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './public/logo.png',
  './public/icon-192.png',
  './public/icon-512.png',
  './css/tokens.css',
  './css/base.css',
  './css/components.css',
  './js/app.js',
  './js/utils/icons.js',
  './js/i18n/index.js',
  './js/db/storage.js',
  './js/engine/examEngine.js',
  './js/engine/licenseEngine.js',
  './js/data/sections.js',
  './js/data/mockTest01.js',
  './js/data/mockTest02.js',
  './js/data/mockTests.js',
  './js/ui/store.js',
  './js/ui/home.js',
  './js/ui/exam.js',
  './js/ui/report.js',
  './js/ui/history.js',
  './js/ui/weakTopics.js',
  './js/ui/license.js',
  './js/ui/activation.js',
  './js/ui/installPrompt.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Network-first with offline cache fallback so updates show immediately when online
// while remaining 100% offline-capable.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(event.request).then((cached) => cached || caches.match('./index.html'))
      )
  );
});
