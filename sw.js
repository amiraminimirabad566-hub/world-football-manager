const CACHE_NAME = "wfm-2026-v10";
const ASSETS = ["./", "./index.html", "./clubdata.js", "./extras.js", "./pro.js", "./realdata.js", "./club-operations.js", "./season-engine.js", "./data/football-data.json", "./manifest.webmanifest", "./icon.svg"];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
  self.skipWaiting();
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))));
  self.clients.claim();
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  const url = new URL(event.request.url);
  const isLiveData = url.pathname.endsWith("/data/football-data.json") || url.pathname.endsWith("/realdata.js") || url.pathname.endsWith("/index.html") || url.pathname.endsWith("/sw.js");
  if (isLiveData) {
    event.respondWith(fetch(event.request, { cache: "no-store" }).then(response => {
      if (response && response.ok && !url.pathname.endsWith("/sw.js")) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
      }
      return response;
    }).catch(() => caches.match(event.request).then(cached => cached || caches.match("./index.html"))));
    return;
  }
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
    if (response && response.ok) {
      const copy = response.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
    }
    return response;
  }).catch(() => caches.match("./index.html"))));
});