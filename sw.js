const scope = new URL(self.registration.scope);
const prefix = "dotling:" + scope.pathname + ":";
const cacheName = prefix + "v5";
const urls = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"]
  .map(path => new URL(path, scope).href);
const assets = new Set(urls);

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(urls.map(url => new Request(url, {cache:"reload"})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const versions = await caches.keys();
    await Promise.all(versions.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const {request} = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) return response;
      } catch {
        // A previously loaded app can open while the device is offline.
      }
      const cache = await caches.open(cacheName);
      return (await cache.match(urls[0])) || Response.error();
    })());
  } else if (assets.has(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      return (await cache.match(request)) || fetch(request);
    })());
  }
});
