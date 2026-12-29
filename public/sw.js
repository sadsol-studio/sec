/* Cache public course materials only. Account and sync requests always use the network. */
const CACHE_PREFIX = "sadsol-sec-public-";
const CACHE = CACHE_PREFIX + "v4";
const STATIC = /^\/(assets|media|datasets)\//;
const RUNTIME = /^\/runtime\/pyodide\/0\.29\.3\/[A-Za-z0-9_.-]+$/;
const PUBLIC_LESSON = /^\/(en|ru)\/(home|onboarding|courses(?:\/[a-z0-9-]+){0,2}|projects(?:\/[a-z0-9-]+){0,2}|contribute|notebook|review|challenges|data-lab)(?:\.data)?\/?$/;
const isPublic = (url) => url.origin === self.location.origin &&
  (url.pathname === "/offline.html" || STATIC.test(url.pathname) || RUNTIME.test(url.pathname) || PUBLIC_LESSON.test(url.pathname));

async function store(request, response) {
  if (!response.ok || response.type === "opaque" || /\b(no-store|private)\b/i.test(response.headers.get("cache-control") ?? "")) return;
  try { await (await caches.open(CACHE)).put(request, response.clone()); } catch { /* storage may be unavailable or full */ }
}

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.add("/offline.html")).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (!isPublic(url)) {
    if (request.mode === "navigate" && /^\/(en|ru)(?:\/|$)/.test(url.pathname)) {
      event.respondWith(fetch(request).catch(async () => (await (await caches.open(CACHE)).match("/offline.html")) ?? Response.error()));
    }
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (STATIC.test(url.pathname) || RUNTIME.test(url.pathname)) {
      const cached = await cache.match(request);
      if (cached) return cached;
    }
    try {
      const response = await fetch(request);
      event.waitUntil(store(request, response));
      return response;
    } catch {
      const cached = await cache.match(request);
      if (cached) return cached;
      if (request.mode === "navigate") return (await cache.match("/offline.html")) ?? Response.error();
      return Response.error();
    }
  })());
});

self.addEventListener("message", (event) => {
  if (event.data?.kind !== "cache-public" || !Array.isArray(event.data.urls)) return;
  const allowed = event.data.urls.slice(0,128).filter(value => typeof value === "string").flatMap(value => {
    try { const url = new URL(value,self.location.origin); return isPublic(url) && !RUNTIME.test(url.pathname) ? [url.href] : []; }
    catch { return []; }
  });
  event.waitUntil(Promise.allSettled([...new Set(allowed)].map(async (url) => {
    const request = new Request(url, {credentials:"omit"});
    const response = await fetch(request);
    await store(request, response);
  })));
});
