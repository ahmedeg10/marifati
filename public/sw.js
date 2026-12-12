/* ============================================================
 * معرفتي — Service Worker (بدون مكتبات)
 *  - التنقل (HTML): الشبكة أولًا مع مهلة، ثم النسخة المخزّنة عند انقطاع الإنترنت.
 *  - /_next/static/*: الكاش أولًا (ملفات مُجزّأة بأسماء ثابتة المحتوى).
 *  - بقية الملفات من نفس النطاق: stale-while-revalidate.
 *  - رسائل من الصفحة:
 *      { type: 'SKIP_WAITING' }
 *      { type: 'CACHE_URLS', urls: string[] }  // لتخزين ملفات الصفحة الحالية للعمل دون إنترنت
 * ============================================================ */

const VERSION = 'v1';
const STATIC_CACHE = 'marifati-static-' + VERSION;
const PAGES_CACHE = 'marifati-pages-' + VERSION;
const RUNTIME_CACHE = 'marifati-runtime-' + VERSION;
const KNOWN_CACHES = [STATIC_CACHE, PAGES_CACHE, RUNTIME_CACHE];
const NAVIGATION_TIMEOUT_MS = 4000;

const OFFLINE_HTML =
  '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<title>معرفتي — غير متصل</title>' +
  '<style>body{font-family:system-ui,Tahoma,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;background:#FAFAFA;color:#1B1F26;text-align:center;padding:1.5rem}' +
  'p{color:#5B6470;line-height:1.8}</style></head><body><main><h1>أنت غير متصل بالإنترنت</h1>' +
  '<p>افتح التطبيق مرة واحدة وأنت متصل ليعمل لاحقًا دون إنترنت.</p></main></body></html>';

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(PAGES_CACHE);
        const response = await fetch('/', { cache: 'reload' });
        if (response && response.ok) await cache.put('/', response);
      } catch (_) {
        /* قد نكون بلا إنترنت أثناء التثبيت: لا بأس */
      }
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith('marifati-') && !KNOWN_CACHES.includes(key))
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (data.type === 'CACHE_URLS' && Array.isArray(data.urls)) {
    event.waitUntil(cacheUrls(data.urls));
  }
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  if (request.headers.get('RSC') || url.searchParams.has('_rsc')) return;

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(request));
    return;
  }

  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  event.respondWith(staleWhileRevalidate(event, request, RUNTIME_CACHE));
});

/* ---------------- استراتيجيات ---------------- */

function isCacheable(response) {
  return !!response && response.status === 200 && response.type === 'basic';
}

function timeout(ms) {
  return new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms));
}

async function handleNavigation(request) {
  const cache = await caches.open(PAGES_CACHE);
  const cached = await cache.match('/');
  try {
    // إن توفرت نسخة مخزّنة نضع مهلة كي لا ينتظر المستخدم شبكة ضعيفة طويلًا
    const fresh = cached
      ? await Promise.race([fetch(request), timeout(NAVIGATION_TIMEOUT_MS)])
      : await fetch(request);
    if (isCacheable(fresh) && new URL(request.url).pathname === '/') {
      cache.put('/', fresh.clone()).catch(() => {});
    }
    return fresh;
  } catch (_) {
    if (cached) return cached;
    return new Response(OFFLINE_HTML, {
      status: 503,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (isCacheable(response)) cache.put(request, response.clone()).catch(() => {});
    return response;
  } catch (_) {
    return Response.error();
  }
}

async function staleWhileRevalidate(event, request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (isCacheable(response)) cache.put(request, response.clone()).catch(() => {});
      return response;
    })
    .catch(() => null);

  if (cached) {
    event.waitUntil(network);
    return cached;
  }
  return (await network) || Response.error();
}

async function cacheUrls(urls) {
  const cache = await caches.open(STATIC_CACHE);
  await Promise.all(
    urls.map(async (value) => {
      try {
        const url = new URL(value, self.location.origin);
        if (url.origin !== self.location.origin) return;
        if (!url.pathname.startsWith('/_next/static/')) return;
        if (await cache.match(url.href)) return;
        const response = await fetch(url.href);
        if (isCacheable(response)) await cache.put(url.href, response);
      } catch (_) {
        /* تجاهل ملفًا واحدًا فاشلًا */
      }
    })
  );
}
