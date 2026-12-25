const CACHE_NAME = 'quran-majid-v1';
const DATA_CACHE = 'quran-majid-data-v1';
const FONT_CACHE = 'quran-majid-fonts-v1';

const APP_SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  const keep = new Set([CACHE_NAME, DATA_CACHE, FONT_CACHE, 'quran-majid-audio-v1']);
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !keep.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Fonts: cache-first (Google Fonts + Tarteel/QUL Indo-Pak Hanafi Nastaleeq)
  if (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com' ||
    url.hostname === 'static-cdn.tarteel.ai'
  ) {
    event.respondWith(
      caches.open(FONT_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok || response.type === 'opaque') {
          cache.put(request, response.clone());
        }
        return response;
      })
    );
    return;
  }

  // Verified Quran APIs & Tafsir CDN: stale-while-revalidate
  if (
    url.hostname === 'api.quran.com' ||
    url.hostname === 'api.alquran.cloud' ||
    url.hostname === 'cdn.jsdelivr.net'
  ) {
    event.respondWith(
      caches.open(DATA_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const network = fetch(request)
          .then((res) => {
            if (res.ok) cache.put(request, res.clone());
            return res;
          })
          .catch(() => cached);
        return cached || network;
      })
    );
    return;
  }

  // Audio requests: check offline audio cache first, never aggressively cache unrequested audio
  if (
    url.hostname === 'download.quranicaudio.com' ||
    url.hostname === 'verses.quran.com' ||
    url.hostname === 'audio.qurancdn.com' ||
    url.hostname === 'cdn.islamic.network' ||
    url.hostname === 'mirrors.quranicaudio.com'
  ) {
    event.respondWith(
      caches.open('quran-majid-audio-v1').then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        return fetch(request);
      })
    );
    return;
  }

  // App navigation & same-origin assets
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(request).then(async (cached) => {
        const fetchPromise = fetch(request)
          .then((response) => {
            if (response.ok && response.type === 'basic') {
              caches.open(CACHE_NAME).then((cache) => cache.put(request, response.clone()));
            }
            return response;
          })
          .catch(() => cached || caches.match('/index.html'));
        return request.mode === 'navigate' ? fetchPromise : cached || fetchPromise;
      })
    );
  }
});
