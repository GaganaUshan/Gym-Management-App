const CACHE_NAME = 'bodyflow-shell-v6';
const SHELL_ASSETS = [
  '/offline/',
  '/manifest.webmanifest',
  '/icons/bodyflow-logo.png',
  '/icons/badge-96.png',
  '/icons/icon-192.png?v=3',
  '/icons/icon-512.png?v=3',
  '/icons/apple-touch-icon.png?v=3',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never intercept Next.js RSC payloads (.txt) or hashed static chunks
  if (url.pathname.endsWith('.txt') || url.pathname.startsWith('/_next/')) {
    return;
  }

  // Network-first for page navigations with clean offline fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const fallback = await caches.match('/offline/');
        return fallback || Response.error();
      })
    );
    return;
  }

  // Network-first for static app icons & manifest so updated PWA icons always propagate
  if (url.pathname.startsWith('/icons/') || url.pathname === '/manifest.webmanifest') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          return res;
        })
        .catch(() => caches.match(request))
    );
  }
});
