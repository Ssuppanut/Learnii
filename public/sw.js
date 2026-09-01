// Learnii service worker — offline support (no ads, no tracking).
// Strategy:
//  - navigations: network-first, fall back to cached page, then app shell "/"
//  - static assets (_next, fonts, icons): stale-while-revalidate / cache-first
const CACHE = "learnii-v1";
const APP_SHELL = ["/", "/conversations", "/speaking", "/vocab", "/progress", "/vocab/quiz", "/manifest.webmanifest", "/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(APP_SHELL).catch(() => {})).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  // Navigations → network first, fall back to cache, then app shell
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(async () => (await caches.match(req)) || (await caches.match("/")) || Response.error())
    );
    return;
  }

  // Google Fonts (cross-origin) → cache-first
  if (!sameOrigin && (url.hostname.includes("fonts.googleapis.com") || url.hostname.includes("fonts.gstatic.com"))) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
            return res;
          }).catch(() => hit || Response.error())
      )
    );
    return;
  }

  // Same-origin static assets → stale-while-revalidate
  if (sameOrigin) {
    event.respondWith(
      caches.match(req).then((hit) => {
        const network = fetch(req)
          .then((res) => {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
            return res;
          })
          .catch(() => hit);
        return hit || network;
      })
    );
  }
});
