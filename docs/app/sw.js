// Star Garden's offline helper: an installed copy still opens without the internet.
// Network first, so every screen gets the newest version as soon as it's online; the last copy it saw is
// kept for when it's offline. Only the page, its icons and its fonts are kept. Data never goes through
// here: saves are POSTs (never cached), and the children's data lives in the browser or the Sheet/server.
const CACHE = "star-garden-v1";
const KEEP = (url) =>
  (url.origin === location.origin && !/\/(api|weather|days\.csv|log\.csv|health|version\.json)$/.test(url.pathname)) ||
  url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || !KEEP(url)) return;
  e.respondWith(fetch(req).then((res) => {
    if (res.ok || res.type === "opaque") { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: url.origin === location.origin }).then((r) => r || (req.mode === "navigate" ? caches.match("./") : Response.error()))));
});
