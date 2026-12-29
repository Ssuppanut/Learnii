// Learnii 汉语 service worker — offline support.
//  - install: every page of the app with the scripts and styles it needs
//  - after activation: stroke-order data, in the background
//  - page navigations: network first, then the cached page, then an "offline" message
//  - app assets, fonts and stroke-order data: cache first, refresh in background
const CACHE = "learnii-zh-v3";
const PAGES = [
  "/", "/start", "/lessons", "/lesson", "/sounds", "/credits", "/dictionary", "/games", "/notebook", "/me", "/games/storm",
  "/games/flashcards", "/games/meaning", "/games/reverse", "/games/listening",
  "/games/pinyin", "/games/match", "/games/sentence", "/games/writing",
  "/strokes/ARPHICPL.TXT",
];
const FILES = ["/manifest.webmanifest", "/icon.svg"];
const CACHEABLE_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com", "cdn.jsdelivr.net"];

/** Cache a page and the /_next/static files its HTML mentions. */
async function addPage(cache, path) {
  const res = await fetch(path, { cache: "no-cache" });
  if (!res.ok) return;
  const html = await res.clone().text();
  await cache.put(path, res);
  const assets = new Set(html.match(/\/_next\/static\/[^"'\\\s)]+\.(?:js|css)/g) || []);
  await Promise.all(
    [...assets].map(async (a) => {
      if (!(await cache.match(a))) await cache.add(a).catch(() => {});
    })
  );
}

async function addStrokes() {
  const cache = await caches.open(CACHE);
  const res = await fetch("/strokes/index.json", { cache: "no-cache" });
  if (!res.ok) return;
  const files = await res.json();
  for (let i = 0; i < files.length; i += 12) {
    await Promise.all(
      files.slice(i, i + 12).map(async (f) => {
        const url = `/strokes/${f}`;
        if (!(await cache.match(url))) await cache.add(url).catch(() => {});
      })
    );
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then(async (c) => {
        await c.addAll(FILES).catch(() => {});
        await Promise.all(PAGES.map((p) => addPage(c, p).catch(() => {})));
      })
      .then(() => self.skipWaiting())
  );
});

/** Stroke data never changes: take it over from the previous version instead of downloading it again. */
async function keepStrokes(old) {
  const [from, to] = await Promise.all([caches.open(old), caches.open(CACHE)]);
  for (const req of await from.keys()) {
    if (!/\/strokes\/[0-9a-f]+\.json$/.test(req.url) || (await to.match(req))) continue;
    const res = await from.match(req);
    if (res) await to.put(req, res);
  }
}

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k.startsWith("learnii-zh-")).map((k) => keepStrokes(k).catch(() => {}).then(() => caches.delete(k)))))
      .then(() => self.clients.claim())
  );
});

// Sent by the page once it is idle, so the first visit isn't slowed down.
self.addEventListener("message", (event) => {
  if (event.data === "cache-strokes") event.waitUntil(addStrokes().catch(() => {}));
});

const OFFLINE = `<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ออฟไลน์</title>
<style>body{font-family:system-ui,sans-serif;background:#fbf6ef;color:#2a1f1b;margin:0;min-height:100vh;display:flex;flex-direction:column;justify-content:center;padding:24px;box-sizing:border-box}a{display:inline-block;margin-top:20px;padding:14px 20px;background:#c0332a;color:#fff;border-radius:12px;text-decoration:none;font-weight:600;text-align:center}@media(prefers-color-scheme:dark){body{background:#16110f;color:#f4ece6}}</style>
<h1>ยังเปิดหน้านี้ตอนออฟไลน์ไม่ได้</h1><p>หน้านี้ยังไม่ได้เก็บไว้ในเครื่อง ต่ออินเทอร์เน็ตแล้วเปิดอีกครั้ง หน้าอื่นที่เก็บไว้แล้วยังใช้ได้</p><a href="/">ไปหน้าแรก</a></html>`;

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(url.pathname, copy)).catch(() => {});
          }
          return res;
        })
        .catch(async () => {
          const hit = await caches.match(url.pathname, { ignoreSearch: true, ignoreVary: true });
          return hit || new Response(OFFLINE, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });
        })
    );
    return;
  }

  // Next.js route data belongs to one build: never serve it from the cache. When it fails
  // offline, Next.js falls back to a normal navigation, which is handled above.
  if (sameOrigin && (url.searchParams.has("_rsc") || req.headers.get("RSC"))) return;

  if (sameOrigin || CACHEABLE_HOSTS.includes(url.hostname)) {
    event.respondWith(
      caches.match(req).then((hit) => {
        const network = fetch(req)
          .then((res) => {
            if (res.ok || res.type === "opaque") {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
            }
            return res;
          })
          .catch(() => hit || Response.error());
        return hit || network;
      })
    );
  }
});
