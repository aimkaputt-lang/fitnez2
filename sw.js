"use strict";
const CACHE = "fitnez2-v3";
const IMAGES = "fitnez2-drawings";
const FILES = ["./", "styles.css", "exercises.js", "guide.js", "app.js", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("fitnez2-") && k !== CACHE && k !== IMAGES).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// GitHub erlaubt 10 Minuten Zwischenspeichern. Ohne diese Änderung zeigt Neuladen so lange die alte Fassung.
function noStore(res) {
  const headers = new Headers(res.headers);
  headers.set("Cache-Control", "no-store");
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

// Erst Netz (für Updates), nach 1,5 Sekunden oder offline aus dem Speicher.
self.addEventListener("fetch", e => {
  const { request } = e;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  if (request.url.endsWith(".webp")) {
    e.respondWith((async () => {
      const cache = await caches.open(IMAGES), hit = await cache.match(request.url);
      if (hit) return hit;
      const res = await fetch(request.url);
      if (res.ok) e.waitUntil(cache.put(request.url, res.clone()));
      return res;
    })());
    return;
  }
  const key = request.mode === "navigate" ? "./" : request;
  // Die Seite hat die alte Fassung: beim Nachsehen immer, beim Laden nur nach Ablauf der Wartezeit.
  let old = request.url.endsWith("?check");
  const url = request.url.replace(/\?check$/, "");
  const network = fetch(url, { cache: "no-cache" });
  e.waitUntil(network.then(async res => {
    if (!res.ok) return;
    const fresh = res.clone(), copy = res.clone(), cache = await caches.open(CACHE), entry = key === "./" ? key : url;
    const before = await cache.match(entry);
    const changed = before && await before.text() !== await copy.text();
    await cache.put(entry, fresh);
    if (changed && old) for (const c of await self.clients.matchAll()) c.postMessage("update");
  }).catch(() => {}));
  const answer = (async () => {
    const cached = await (await caches.open(CACHE)).match(key, { ignoreSearch: true });
    if (!cached) return network;
    const timeout = new Promise(r => setTimeout(() => { old = true; r(cached); }, 1500));
    return Promise.race([network.then(r => r.ok ? r : cached, () => cached), timeout]);
  })();
  e.respondWith(answer.then(noStore));
});
