// Offline cache: serve from cache at once, refresh it in the background (new version shows on next launch).
// program.json is never cached here: the paid program is not on the server; the app keeps the user's copy in IndexedDB.
const CACHE = "trening-v1";
const SHELL = ["./", "index.html", "manifest.webmanifest", "apple-touch-icon.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: "reload"})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const ours = url.origin === location.origin && url.pathname.startsWith(new URL("./", location).pathname);
  const fonts = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  if ((!ours && !fonts) || url.pathname.endsWith("program.json")) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const key = ours && req.mode === "navigate" ? "index.html" : req;
    const hit = await c.match(key, {ignoreSearch: ours});
    const net = fetch(req).then(r => { if (r.ok || r.type === "opaque") c.put(key, r.clone()); return r; }).catch(() => hit || Response.error());
    if (hit) { e.waitUntil(net); return hit; }
    return net;
  }));
});
