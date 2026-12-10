// Minimal service worker: caches the app shell so it loads instantly and
// works offline after the first visit. Doesn't try to be clever about
// updates — on each new visit it refreshes the cache from the network
// when possible, but falls back to cache if offline.
const CACHE_NAME = "shelf-ledger2-v1";
const FILES_TO_CACHE = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];

const LIBS = ["https://cdn.tailwindcss.com", "https://unpkg.com/react@18.3.1/umd/react.production.min.js", "https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js", "https://unpkg.com/@babel/standalone@7.26.4/babel.min.js"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await cache.addAll(FILES_TO_CACHE);
      await Promise.all(LIBS.map(async (url) => {
        const res = await fetch(url, { mode: url.includes("tailwind") ? "no-cors" : "cors" });
        await cache.put(url, res);
      }));
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith("shelf-ledger2-") && k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (event.request.method === "GET" && (response.ok || response.type === "opaque")) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
