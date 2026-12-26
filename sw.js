/**
 * Linh & Lam Vocab Studio — Offline Service Worker (v10)
 * Scoped cache with automatic old-cache cleanup and query-tolerant navigation fallback.
 */
const CACHE_PREFIX = 'linhlam-notebook-';
const CACHE_NAME = 'linhlam-notebook-v11';
const APP_SHELL = [
  './',
  './index.html',
  './app.js',
  './core-utils.js',
  './vocab-bank.js',
  './manifest.webmanifest',
  './icons/favicon-32.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  // Offline-tolerant navigation (including URLs with ?query parameters)
  if (req.mode === 'navigate' && sameOrigin) {
    event.respondWith(
      fetch(req)
        .then(res => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then(cache => cache.put('./index.html', copy)).catch(() => {});
          }
          return res;
        })
        .catch(() =>
          caches.open(CACHE_NAME).then(cache =>
            cache.match(req, { ignoreSearch: true })
              .then(hit => hit || cache.match('./index.html', { ignoreSearch: true }))
              .then(hit => hit || cache.match('./', { ignoreSearch: true }))
          )
        )
    );
    return;
  }

  // Same-origin static assets: stale-while-revalidate (scoped to own cache)
  if (sameOrigin) {
    event.respondWith(
      caches.open(CACHE_NAME).then(cache =>
        cache.match(req, { ignoreSearch: true }).then(cached => {
          const net = fetch(req).then(res => {
            if (res && res.ok && res.type === 'basic') {
              const copy = res.clone();
              cache.put(req, copy).catch(() => {});
            }
            return res;
          }).catch(() => cached);
          return cached || net;
        })
      )
    );
    return;
  }

  // Cache Google Fonts stylesheets & font files for clean offline typography
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(CACHE_NAME).then(cache =>
        cache.match(req).then(cached => cached || fetch(req).then(res => {
          if (res && res.ok) {
            const copy = res.clone();
            cache.put(req, copy).catch(() => {});
          }
          return res;
        }).catch(() => cached))
      )
    );
  }
});
