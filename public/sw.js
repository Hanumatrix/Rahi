/**
 * Rahi Service Worker
 * 
 * Implements offline-first caching strategy for the telemedicine PWA.
 * 
 * ACADEMIC EXPLANATION:
 * Service Workers are JavaScript files that run in the background,
 * separate from the web page. They enable:
 * 1. Caching of assets for offline access
 * 2. Background sync when connectivity is restored
 * 3. Push notifications (not implemented in this version)
 * 
 * CACHING STRATEGIES:
 * - Cache First: For static assets (images, fonts, CSS, JS)
 * - Network First: For API calls (with cache fallback)
 * - Stale While Revalidate: For HTML pages
 */

const CACHE_NAME = 'rahi-v5';
const OFFLINE_URL = '/offline.html';

// Assets to cache on install
// IMPORTANT: Do NOT pre-cache HTML pages ('/', '/assessment', etc.)
// because their HTML embeds build-specific _next/static/... URLs that
// change on every restart. Pages are handled by stale-while-revalidate
// on navigation. Only pre-cache truly static public/ files.
const STATIC_ASSETS = [
  '/offline.html',
  '/manifest.json',
  '/icon-512.png',
  '/favicon.ico',
];

// Install Event - Cache static assets
self.addEventListener('install', (event) => {
  console.log('[ServiceWorker] Install');
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async (cache) => {
        console.log('[ServiceWorker] Caching static assets');
        // Cache each asset individually so one failure doesn't block install
        for (const url of STATIC_ASSETS) {
          try {
            await cache.add(url);
          } catch (err) {
            console.warn('[ServiceWorker] Failed to cache:', url, err);
          }
        }
      })
      .then(() => {
        // Skip waiting to activate immediately
        return self.skipWaiting();
      })
  );
});

// Activate Event - Clean up old caches
self.addEventListener('activate', (event) => {
  console.log('[ServiceWorker] Activate');
  
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((name) => name !== CACHE_NAME)
            .map((name) => {
              console.log('[ServiceWorker] Deleting old cache:', name);
              return caches.delete(name);
            })
        );
      })
      .then(() => {
        // Take control of all pages immediately
        return self.clients.claim();
      })
  );
});

// Fetch Event - Serve from cache or network
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  
  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }
  
  // Skip chrome-extension and other non-http(s) requests
  if (!url.protocol.startsWith('http')) {
    return;
  }

  // Skip Next.js HMR / dev-only requests entirely
  if (url.pathname.includes('/_next/webpack-hmr') ||
      url.pathname.includes('__nextjs') ||
      url.pathname.startsWith('/_next/data')) {
    return;
  }
  
  // API requests - Network First with Cache Fallback
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(networkFirstStrategy(request));
    return;
  }

  // Next.js build assets (_next/static/...) - Network First
  // These have hashed filenames that change every build, so cache-first
  // would serve stale 404s. Network-first ensures fresh assets while
  // still caching them for genuine offline use.
  if (url.pathname.startsWith('/_next/')) {
    event.respondWith(networkFirstStrategy(request));
    return;
  }
  
  // Public static assets (images, icons, manifest) - Cache First
  if (isStaticAsset(url.pathname)) {
    event.respondWith(cacheFirstStrategy(request));
    return;
  }
  
  // HTML pages - Stale While Revalidate
  event.respondWith(staleWhileRevalidate(request));
});

/**
 * Network First Strategy
 * Try network, fall back to cache, finally show offline page
 */
async function networkFirstStrategy(request) {
  try {
    const networkResponse = await fetch(request);
    
    // Only cache successful responses
    if (networkResponse.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, networkResponse.clone());
    }
    
    return networkResponse;
  } catch (error) {
    // Network failed — try cache
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }

    // For API requests return a JSON error
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      return new Response(
        JSON.stringify({ error: 'Offline', message: 'No cached data available' }),
        { 
          status: 503,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }
    
    // For other assets, return a simple 404
    return new Response('Asset not available offline', { status: 404 });
  }
}

/**
 * Cache First Strategy
 * Try cache, fall back to network (used for truly static public/ assets)
 */
async function cacheFirstStrategy(request) {
  const cachedResponse = await caches.match(request);
  
  if (cachedResponse) {
    return cachedResponse;
  }
  
  try {
    const networkResponse = await fetch(request);
    
    // Cache the new response only if successful
    if (networkResponse.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, networkResponse.clone());
    }
    
    return networkResponse;
  } catch (error) {
    console.log('[ServiceWorker] Cache and network failed:', request.url);
    return new Response('Asset not available offline', { status: 404 });
  }
}

/**
 * Stale While Revalidate Strategy
 * Return cached version immediately, update cache in background.
 * If both cache and network fail, show offline fallback for navigation.
 */
async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cachedResponse = await cache.match(request);
  
  // Fetch in background
  const fetchPromise = fetch(request)
    .then((networkResponse) => {
      if (networkResponse.ok) {
        cache.put(request, networkResponse.clone());
      }
      return networkResponse;
    })
    .catch(async () => {
      // Network failed
      const fallbackResponse = await cache.match(request);
      if (fallbackResponse) return fallbackResponse;

      // If it's a page navigation, return the offline fallback
      if (request.mode === 'navigate') {
        const offlinePage = await caches.match(OFFLINE_URL);
        if (offlinePage) return offlinePage;
        // Last resort: a simple offline response
        return new Response(
          '<html><body style="background:#050508;color:#f0f0f5;font-family:Inter,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;text-align:center"><div><h1>📡 You are offline</h1><p style="color:#94949e">Rahi will resume when your connection is restored.<br>AI Symptom Check still works offline!</p></div></body></html>',
          { status: 503, headers: { 'Content-Type': 'text/html' } }
        );
      }
      return null;
    });
  
  // Return cached response immediately if available
  return cachedResponse || fetchPromise;
}

/**
 * Check if request is for a truly static public asset
 * (NOT _next/static — those are handled separately above)
 */
function isStaticAsset(pathname) {
  // Only match files in the public/ root (not _next/ build assets)
  if (pathname.startsWith('/_next/')) return false;

  const staticExtensions = [
    '.png', '.jpg', '.jpeg', '.gif', '.svg', 
    '.ico', '.woff', '.woff2', '.ttf', '.eot',
    '.json', '.webmanifest'
  ];
  
  return staticExtensions.some(ext => pathname.endsWith(ext));
}

// Background Sync Event - Sync queued data when online
self.addEventListener('sync', (event) => {
  console.log('[ServiceWorker] Background sync:', event.tag);
  
  if (event.tag === 'sync-assessments') {
    event.waitUntil(syncAssessments());
  }
  
  if (event.tag === 'sync-appointments') {
    event.waitUntil(syncAppointments());
  }
});

/**
 * Sync queued assessments to server
 * This is called when connectivity is restored
 */
async function syncAssessments() {
  // This will be handled by the main app's sync logic
  // Service worker just triggers the sync event
  const clients = await self.clients.matchAll();
  clients.forEach(client => {
    client.postMessage({ type: 'SYNC_ASSESSMENTS' });
  });
}

/**
 * Sync queued appointments to server
 */
async function syncAppointments() {
  const clients = await self.clients.matchAll();
  clients.forEach(client => {
    client.postMessage({ type: 'SYNC_APPOINTMENTS' });
  });
}

// Message handler for manual cache updates
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  
  if (event.data && event.data.type === 'CACHE_URLS') {
    event.waitUntil(
      caches.open(CACHE_NAME).then(async (cache) => {
        // Cache each URL individually to avoid one failure breaking all
        for (const url of (event.data.urls || [])) {
          try {
            await cache.add(url);
          } catch (err) {
            console.warn('[ServiceWorker] Failed to cache URL:', url, err);
          }
        }
      })
    );
  }
});
