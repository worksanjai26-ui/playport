/* PlayPort offline copies.
   Pages: network first; the last good copy is kept so a page you opened
   still opens without internet. App files and photos: kept after first load.
   Nothing under /api is stored. Signing out wipes the page copies. */
const PAGES = "pp-pages-v1";
const STATIC = "pp-static-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== PAGES && k !== STATIC).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "clear-pages") caches.delete(PAGES);
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.method === "POST" && url.pathname === "/api/auth/logout") {
    event.waitUntil(caches.delete(PAGES));
    return;
  }
  if (req.method !== "GET" || url.pathname.startsWith("/api/")) return;

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/images/")) {
    event.respondWith(
      caches.open(STATIC).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      })
    );
    return;
  }

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && !res.redirected) {
            const copy = res.clone();
            caches.open(PAGES).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(PAGES);
          return (
            (await cache.match(req)) ||
            (await cache.match("/")) ||
            new Response(
              "<!doctype html><meta name=viewport content='width=device-width'><title>Offline</title><body style='font-family:system-ui;padding:24px'><h1>You're offline</h1><p>This page wasn't saved on your phone yet. Connect to the internet and try again.</p><button onclick='location.reload()' style='background:#FF5500;color:#fff;border:0;border-radius:999px;padding:12px 20px;font-weight:700'>Try again</button>",
              { headers: { "Content-Type": "text/html; charset=utf-8" } }
            )
          );
        })
    );
  }
});
