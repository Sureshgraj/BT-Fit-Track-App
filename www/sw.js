// BT FitTrack PWA Service Worker (Web only — never registered inside the native Android Capacitor APK).
// Network-first for app shell/scripts so Vercel deploys update immediately; offline fallback from cache.
// Never intercepts Supabase API/Auth/Storage requests or non-GET calls.
const CACHE_NAME = 'bt-fittrack-pwa-v2.3.3';
const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/app-icon.webp',
  '/logo-light.webp',
  '/splash.webp',
  '/poster-logo.png',
  '/ft-config.js',
  '/ft-v2-bridge.js',
  '/v2-nutrition.js',
  '/v2-rewards.js',
  '/ft-cloud.js',
  '/ft-profile-sync.js',
  '/ft-progress-sync.js',
  '/ft-full-sync.js',
  '/ft-trans-tpl.js',
  '/ft-trans-sync.js',
  '/ft-shared-posters.js',
  '/ft-trans-gallery.js',
  '/ft-sync.js',
  '/ft-trainer.js',
  '/ft-community.js',
  '/ft-notify.js',
  '/ft-back.js',
  '/ft-pwa.js'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(APP_SHELL.map((url) => cache.add(url).catch(() => {})))
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }

  // Only handle same-origin HTTP(S) assets; never touch Supabase or external APIs.
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/rest/') || url.pathname.startsWith('/auth/') || url.pathname.startsWith('/storage/')) return;
  if (url.pathname === '/sw.js' || url.pathname === '/dp-lib.txt' || url.pathname === '/dp-wk.txt') return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((hit) => hit || (req.mode === 'navigate' ? caches.match('/index.html') : undefined))
      )
  );
});
