"use strict";
const CACHE = "fitnez2-v1";
const FILES = ["./", "styles.css", "exercises.js", "app.js", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("fitnez2-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Erst Netz (für Updates), nach 1,5 Sekunden oder offline aus dem Speicher.
self.addEventListener("fetch", e => {
  const { request } = e;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  const key = request.mode === "navigate" ? "./" : request;
  const network = fetch(request.url, { cache: "no-cache" }).then(async res => {
    if (res.ok) await (await caches.open(CACHE)).put(key, res.clone());
    return res;
  });
  e.waitUntil(network.catch(() => {}));
  e.respondWith((async () => {
    const cached = await (await caches.open(CACHE)).match(key, { ignoreSearch: true });
    if (!cached) return network;
    const timeout = new Promise(r => setTimeout(r, 1500, cached));
    return Promise.race([network.then(r => r.ok ? r : cached, () => cached), timeout]);
  })());
});
