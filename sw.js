/**
 * Service Worker — omari.vercel.app
 * Strategy:
 *   HTML pages      → Network-first  (always fresh, offline fallback)
 *   CSS / JS        → Cache-first    (instant, background revalidation)
 *   Images / Fonts  → Cache-first    (immutable for a year)
 *   CDN assets      → Stale-while-revalidate
 */

const CACHE_VERSION  = 'v30';
const STATIC_CACHE   = `static-${CACHE_VERSION}`;
const CDN_CACHE      = `cdn-${CACHE_VERSION}`;
const PAGE_CACHE     = `pages-${CACHE_VERSION}`;
const ALL_CACHES     = [STATIC_CACHE, CDN_CACHE, PAGE_CACHE];

/* ── Assets to pre-cache on install ──────────────────────────────────── */
const PRECACHE_STATIC = [
  "/",
  "/index.html",
  "/projects",
  "/certifications",
  "/style.css",
  "/script.js",
  "/games",
  "/games/",
  "/games/index.html",
  "/games/games.css",
  "/games/shared.css",
  "/games/game-skins.css",
  "/games/game-ui.js",
  "/js/certificates.js",
  "/games/library.js",
  "/site.css",
  "/js/site.js",
  "/fonts/space-grotesk.ttf",
  "/games/catalog.json",
  "/games/wordle.css",
  "/games/space-assets/playerShip1_blue.png",
  "/games/space-assets/playerShip3_orange.png",
  "/games/space-assets/laserBlue01.png",
  "/games/tower-assets/skyBackground.png",
  "/games/tower-assets/base.png",
  "/games/tower-assets/block.png",
  "/404.html",
  "/offline.html",
  "/Images/logo.png",
  "/Images/og-image.png",
  "/Images/wordle-game.jpg",
  "/Images/wordle-game.webp",
  "/Images/TDEC-company.webp",
  "/Images/calculator.webp",
  "/Images/todo.webp",
  "/games/wordle",
  "/games/wordle.html",
  "/games/previews/wordle.webp",
  "/games/wordle.js",
  "/games/snake",
  "/games/snake.html",
  "/games/previews/snake.webp",
  "/games/snake.js",
  "/games/tetris",
  "/games/tetris.html",
  "/games/previews/tetris.webp",
  "/games/tetris.js",
  "/games/flappy",
  "/games/flappy.html",
  "/games/previews/flappy.webp",
  "/games/flappy.js",
  "/games/tower",
  "/games/tower.html",
  "/games/previews/tower.webp",
  "/games/tower-game.js",
  "/games/2048",
  "/games/2048.html",
  "/games/previews/2048.webp",
  "/games/2048.js",
  "/games/memory",
  "/games/memory.html",
  "/games/previews/memory.webp",
  "/games/memory.js",
  "/games/tictactoe",
  "/games/tictactoe.html",
  "/games/previews/tictactoe.webp",
  "/games/tictactoe.js",
  "/games/connect4",
  "/games/connect4.html",
  "/games/previews/connect4.webp",
  "/games/connect4.js",
  "/games/space",
  "/games/space.html",
  "/games/previews/space.webp",
  "/games/space.js",
  "/games/whack",
  "/games/whack.html",
  "/games/previews/whack.webp",
  "/games/whack.js",
  "/games/pong",
  "/games/pong.html",
  "/games/previews/pong.webp",
  "/games/pong.js",
  "/games/dice-wars",
  "/games/dice-wars.html",
  "/games/previews/dice-wars.webp",
  "/games/dice-wars.js"
];

/* ── CDN resources to cache on first use ─────────────────────────────── */
const CDN_ORIGINS = [
  'https://fonts.googleapis.com',
  'https://fonts.gstatic.com',
  'https://cdn.jsdelivr.net',
  'https://cdnjs.cloudflare.com',
];

/* ══════════════════════════════════════════════════════════════════════
   INSTALL — pre-cache all static assets
══════════════════════════════════════════════════════════════════════ */
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) =>
      // Resilient precache: a single 404 must NOT abort install
      Promise.all(
        PRECACHE_STATIC.map((url) =>
          cache.add(new Request(url, { cache: 'reload' })).catch(() => null)
        )
      )
    )
  );
});

/* ══════════════════════════════════════════════════════════════════════
   ACTIVATE — delete old cache versions
══════════════════════════════════════════════════════════════════════ */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => !ALL_CACHES.includes(key))
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

/* ══════════════════════════════════════════════════════════════════════
   FETCH — route-based caching strategy
══════════════════════════════════════════════════════════════════════ */
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Only handle GET requests
  if (request.method !== 'GET') return;

  // Skip Vercel analytics / speed insights
  if (url.hostname.includes('vercel-insights') || url.pathname.startsWith('/_vercel')) return;

  // ── CDN resources: stale-while-revalidate ──────────────────────────
  if (CDN_ORIGINS.some((origin) => request.url.startsWith(origin))) {
    event.respondWith(staleWhileRevalidate(request, CDN_CACHE));
    return;
  }

  // ── Images & fonts: cache-first (long-lived) ──────────────────────
  if (
    request.destination === 'image' ||
    request.destination === 'font' ||
    url.pathname.match(/\.(png|jpg|jpeg|webp|svg|woff2?|ttf|otf)$/)
  ) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  // ── CSS & JS: cache-first with background refresh ─────────────────
  if (url.pathname.match(/\.(css|js)$/)) {
    event.respondWith(staleWhileRevalidate(request, STATIC_CACHE));
    return;
  }

  // ── HTML pages: network-first, offline fallback ───────────────────
  if (
    request.destination === 'document' ||
    request.headers.get('accept')?.includes('text/html') ||
    url.pathname === '/' || url.pathname.endsWith('.html')
  ) {
    event.respondWith(networkFirst(request, PAGE_CACHE));
    return;
  }

  // ── Everything else: network with cache fallback ──────────────────
  event.respondWith(networkFirst(request, STATIC_CACHE));
});

/* ══════════════════════════════════════════════════════════════════════
   STRATEGY HELPERS
══════════════════════════════════════════════════════════════════════ */

/** Cache-first: serve from cache, fall back to network + cache the result */
async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(cacheName);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    return new Response('Offline', { status: 503 });
  }
}

/** Network-first: always try network, fall back to cache, then offline page */
async function networkFirst(request, cacheName) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(cacheName);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    // Offline fallback for HTML
    const offline = await caches.match('/offline.html');
    return offline || new Response('Offline', { status: 503 });
  }
}

/** Stale-while-revalidate: serve cache immediately, refresh in background */
async function staleWhileRevalidate(request, cacheName) {
  const cache   = await caches.open(cacheName);
  const cached  = await cache.match(request);
  const fetchPromise = fetch(request).then((response) => {
    if (response.ok) cache.put(request, response.clone());
    return response;
  }).catch(() => null);

  return cached || fetchPromise;
}
