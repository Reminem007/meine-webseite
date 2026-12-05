/* Meine Daten: Offline-Speicher für Dashboard und Tagebuch.
   Immer zuerst das Netz (neue Seiten und Daten kommen sofort), ohne Netz die letzte gespeicherte Fassung.
   Gespeichert wird nur, was ohnehin öffentlich auf der Website liegt: die Seiten und die verschlüsselten Dateien.
   Anfragen an GitHub (Tagebuch-Einträge) laufen nicht hier durch; das Tagebuch hat dafür seinen eigenen Speicher. */
const CACHE = "meine-daten-v1";
const BASE = new URL("./", self.location).pathname;          // z. B. /meine-webseite/
const SHELL = ["dashboard/", "tagebuch/", "app.webmanifest", "icons/icon-192.png", "icons/icon-512.png"];
const MINE = /^(dashboard|tagebuch)\/|^app\.webmanifest$|^icons\//;

self.addEventListener("install", (ev) => {
  ev.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(p => BASE + p))).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (ev) => {
  ev.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("meine-daten-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (ev) => {
  const req = ev.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;
  let rel = url.pathname.slice(BASE.length);
  if (!MINE.test(rel)) return;                                 // andere Teile der Website nicht anfassen
  rel = rel.replace(/index\.html$/, "");                       // dashboard/index.html = dashboard/
  const key = BASE + rel;                                      // ohne ?zeitstempel
  ev.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(req, { cache: "no-store" });
      if (res.ok) cache.put(key, res.clone());
      return res;
    } catch (e) {
      const hit = await cache.match(key);
      if (hit) return hit;
      throw e;
    }
  })());
});
