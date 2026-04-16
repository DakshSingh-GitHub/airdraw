const CACHE_NAME = 'airdraw-shell-v1';
const PRECACHE_URLS = [
  '/',
  '/manifest.webmanifest',
  '/icons/icon-192.svg',
  '/icons/icon-512.svg',
];

async function cacheUrl(cache, url) {
  try {
    await cache.add(url);
  } catch {
    // Ignore assets that are unavailable during install.
  }
}

async function precacheAppShell() {
  const cache = await caches.open(CACHE_NAME);

  for (const url of PRECACHE_URLS) {
    await cacheUrl(cache, url);
  }

  try {
    const response = await fetch('/');
    if (!response.ok) return;

    const html = await response.text();
    const assetUrls = new Set();
    const matches = html.matchAll(/(?:src|href)="([^"]+)"/g);

    for (const match of matches) {
      const rawUrl = match[1];
      if (!rawUrl || rawUrl.startsWith('data:') || rawUrl.startsWith('mailto:')) continue;

      try {
        const resolved = new URL(rawUrl, self.location.origin);
        if (resolved.origin === self.location.origin) {
          assetUrls.add(resolved.href);
        }
      } catch {
        // Skip malformed URLs.
      }
    }

    await Promise.all([...assetUrls].map((url) => cacheUrl(cache, url)));
  } catch {
    // If the app shell cannot be fetched, the app still runs online.
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      await precacheAppShell();
      self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => (key === CACHE_NAME ? Promise.resolve() : caches.delete(key))));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const {request} = event;
  const url = new URL(request.url);

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          return await fetch(request);
        } catch {
          const cache = await caches.open(CACHE_NAME);
          const cached = await cache.match('/');
          return cached || Response.error();
        }
      })(),
    );
    return;
  }

  if (url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      if (cached) return cached;

      try {
        const response = await fetch(request);
        if (response && response.ok) {
          cache.put(request, response.clone());
        }
        return response;
      } catch {
        return cached || Response.error();
      }
    })(),
  );
});
