const CACHE_VERSION = 'v23';
const PRECACHE_NAME = `yamli-pro-core-${CACHE_VERSION}`;
const RUNTIME_ASSETS_CACHE = `yamli-pro-assets-${CACHE_VERSION}`;
const FONTS_CACHE = `yamli-pro-fonts-${CACHE_VERSION}`;
const CDN_CACHE = `yamli-pro-cdn-${CACHE_VERSION}`;

const ALL_ACTIVE_CACHES = [
  PRECACHE_NAME,
  RUNTIME_ASSETS_CACHE,
  FONTS_CACHE,
  CDN_CACHE
];

// Critical local shell, scripts, styles, fonts, and icons required offline
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/dictionary.html',
  '/cheat-sheet.html',
  '/settings.html',
  '/support.html',
  '/grants-brief.html',
  '/extension.html',
  '/contact.html',
  '/return-policy/',
  '/return-policy/index.html',
  '/theme.js',
  '/theme.js?v=7',
  '/v2-core.js',
  '/v2-core.js?v=6',
  '/stripe-config.js',
  '/stripe-config.js?v=6',
  '/yamli_spacebar_handler_v4.js',
  '/style.css',
  '/fonts.css',
  '/fonts.css?v=4',
  '/site.webmanifest',
  '/font/regular.woff2',
  '/font/ioskeley/IoskeleyMono-Light.woff2',
  '/font/ioskeley/IoskeleyMono-Regular.woff2',
  '/font/ioskeley/IoskeleyMono-Medium.woff2',
  '/font/ioskeley/IoskeleyMono-SemiBold.woff2',
  '/font/ioskeley/IoskeleyMono-Bold.woff2',
  '/font/ioskeley/IoskeleyMono-ExtraBold.woff2',
  '/font/ioskeley/IoskeleyMono-Black.woff2',
  '/assets/aistudio/screen_7392185d.png',
  '/images/favicon/apple-touch-icon.png',
  '/images/favicon/favicon-96x96.png',
  '/images/favicon/favicon.svg',
  '/images/favicon/favicon.ico',
  '/images/favicon/web-app-manifest-192x192.png',
  '/images/favicon/web-app-manifest-512x512.png',
  '/icon/home.svg',
  '/icon/pwa.svg'
];

// Best-effort external critical assets (fonts CSS, Material Icons CSS, Tailwind Play CDN)
const EXTERNAL_WARM_URLS = [
  {
    url: 'https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400;1,700&family=Hanken+Grotesk:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700&family=Lateef&family=Noto+Naskh+Arabic:wght@400;500;600;700&family=Reem+Kufi:wght@400;600;700&family=Scheherazade+New:wght@400;500;600;700&family=Tajawal:wght@400;500;700&display=swap',
    cache: FONTS_CACHE
  },
  {
    url: 'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200',
    cache: FONTS_CACHE
  },
  {
    url: 'https://cdn.tailwindcss.com?plugins=forms,container-queries',
    cache: CDN_CACHE
  }
];

function fetchWithTimeout(request, timeoutMs) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Network timeout')), timeoutMs);
    fetch(request)
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

async function precacheResilient() {
  const coreCache = await caches.open(PRECACHE_NAME);
  await Promise.allSettled(
    PRECACHE_URLS.map(async (url) => {
      try {
        const res = await fetch(url, { cache: 'reload' });
        if (res && res.ok) {
          await coreCache.put(url, res);
        }
      } catch (err) {
        console.warn('[SW] Precache skipped:', url, err);
      }
    })
  );

  // Best-effort warming of external font stylesheets & Tailwind runtime
  await Promise.allSettled(
    EXTERNAL_WARM_URLS.map(async (entry) => {
      try {
        const cache = await caches.open(entry.cache);
        const res = await fetch(entry.url, { mode: 'no-cors' });
        if (res && (res.ok || res.type === 'opaque')) {
          await cache.put(entry.url, res);
        }
      } catch (err) {
        // Ignore offline/network failures during optional external warm-up
      }
    })
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    precacheResilient().then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      if (self.registration && self.registration.navigationPreload) {
        try {
          await self.registration.navigationPreload.enable();
        } catch (err) {}
      }
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames
          .filter((name) => (name.startsWith('yamli-store') || name.startsWith('yamli-pro-')) && !ALL_ACTIVE_CACHES.includes(name))
          .map((name) => caches.delete(name))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (!event.data) return;
  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (event.data.type === 'CLAIM_CLIENTS') {
    self.clients.claim();
  } else if (event.data.type === 'WARM_CACHE') {
    event.waitUntil(precacheResilient());
  }
});

// Strategy 1: Network-first with 2.5s low-connectivity timeout + offline cache fallback (for HTML pages)
async function handleNavigationRequest(event) {
  const request = event.request;
  const cache = await caches.open(PRECACHE_NAME);

  try {
    const preload = await event.preloadResponse;
    if (preload && preload.ok) {
      cache.put(request, preload.clone());
      return preload;
    }
    const networkResponse = await fetchWithTimeout(request, 2500);
    if (networkResponse && networkResponse.ok) {
      cache.put(request, networkResponse.clone());
      return networkResponse;
    }
  } catch (err) {
    // Slow network ("lie-fi") or offline -> fall back to cached shell immediately
  }

  const cachedExact = await caches.match(request, { ignoreSearch: true });
  if (cachedExact) return cachedExact;

  const fallbackHome = await caches.match('/index.html');
  if (fallbackHome) return fallbackHome;

  return new Response('<!doctype html><html dir="rtl" lang="ar"><meta charset="utf-8"><title>YamliMobile Offline</title><body style="font-family:sans-serif;text-align:center;padding:3rem"><h2>تعذر الاتصال بالشبكة</h2><p>أعد المحاولة عند توفر الاتصال.</p></body></html>', {
    status: 503,
    headers: { 'Content-Type': 'text/html; charset=utf-8' }
  });
}

// Strategy 2: Cache-first for immutable font files & Google Fonts stylesheets
async function handleFontsRequest(request) {
  const cache = await caches.open(FONTS_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;

  try {
    const networkResponse = await fetch(request);
    if (networkResponse && (networkResponse.ok || networkResponse.type === 'opaque')) {
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (err) {
    return Response.error();
  }
}

// Strategy 3: Stale-while-revalidate for local static assets & Tailwind CDN
async function handleStaleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  const networkFetch = fetch(request)
    .then((networkResponse) => {
      if (networkResponse && (networkResponse.ok || networkResponse.type === 'opaque')) {
        cache.put(request, networkResponse.clone());
      }
      return networkResponse;
    })
    .catch(() => null);

  if (cached) {
    return cached;
  }

  const networkRes = await networkFetch;
  if (networkRes) return networkRes;

  return Response.error();
}

// Strategy 4: Network-first with short timeout for JS/CSS & Yamli external JS bundle
async function handleExternalScriptWithFallback(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const networkResponse = await fetchWithTimeout(request, 2500);
    if (networkResponse && (networkResponse.ok || networkResponse.type === 'opaque')) {
      cache.put(request, networkResponse.clone());
      return networkResponse;
    }
  } catch (err) {}

  const cached = await caches.match(request, { ignoreSearch: true });
  if (cached) return cached;
  return Response.error();
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') {
    return;
  }

  const reqUrl = new URL(request.url);

  // External critical resources (Google Fonts, Material Symbols, Tailwind CDN, Yamli API JS)
  if (reqUrl.origin !== self.location.origin) {
    if (reqUrl.hostname === 'fonts.googleapis.com' || reqUrl.hostname === 'fonts.gstatic.com') {
      event.respondWith(handleFontsRequest(request));
      return;
    }
    if (reqUrl.hostname === 'cdn.tailwindcss.com') {
      event.respondWith(handleStaleWhileRevalidate(request, CDN_CACHE));
      return;
    }
    if (reqUrl.hostname === 'api.yamli.com' && reqUrl.pathname.startsWith('/js/')) {
      event.respondWith(handleExternalScriptWithFallback(request, CDN_CACHE));
      return;
    }
    return;
  }

  // Do not self-cache sw.js aggressively during fetch so browser SW update checks stay fresh
  if (reqUrl.pathname === '/sw.js') {
    return;
  }

  // Same-origin HTML navigation requests
  if (request.mode === 'navigate' || (request.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(handleNavigationRequest(event));
    return;
  }

  // Same-origin JS/CSS use network-first (2.5s timeout) so updated modules never lag behind HTML
  if (reqUrl.pathname.endsWith('.js') || reqUrl.pathname.endsWith('.css')) {
    event.respondWith(handleExternalScriptWithFallback(request, PRECACHE_NAME));
    return;
  }

  // Same-origin static assets (WOFF2 fonts, SVG/PNG/ICO icons, Web App Manifest)
  event.respondWith(handleStaleWhileRevalidate(request, RUNTIME_ASSETS_CACHE));
});

self.addEventListener('push', (event) => {
  let data = {};
  if (event.data) {
    try {
      data = event.data.json();
    } catch (jsonErr) {
      try {
        const text = event.data.text();
        try {
          data = JSON.parse(text);
        } catch {
          data = { title: 'YamliMobile', body: text };
        }
      } catch (textErr) {
        data = { title: 'YamliMobile', body: 'New notification' };
      }
    }
  } else {
    data = { title: 'YamliMobile', body: 'New notification received' };
  }

  const title = data.title || data.notification?.title || 'YamliMobile';
  const body = data.body || data.message || data.notification?.body || 'New notification';
  const icon = data.icon || '/images/favicon/web-app-manifest-192x192.png';

  const options = {
    body,
    icon,
    badge: '/images/favicon/favicon-96x96.png',
    tag: data.tag || 'yamli-notification',
    requireInteraction: false,
    renotify: false,
    silent: false,
    actions: [
      { action: 'open', title: 'فتح', icon: '/icon/home.svg' },
      { action: 'close', title: 'إغلاق' }
    ],
    data
  };

  event.waitUntil(
    self.registration.showNotification(title, options).catch(() => {
      return self.registration.showNotification('YamliMobile', {
        body: 'New notification',
        icon: '/images/favicon/web-app-manifest-192x192.png'
      });
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  if (event.action === 'open' || !event.action) {
    event.waitUntil(clients.openWindow('/'));
  }
});
