
const CACHE_NAME = "POTFOT-v4";

const CORE_FILES = [
  "/POTFOT/",
  "/POTFOT/index.html",
  "/POTFOT/scripts/style.css",
  "/POTFOT/javascript/random-quote-homepage.js",
  "/POTFOT/javascript/sermons.js",
  "/POTFOT/manifest.json",
  "/POTFOT/media/images/favicon/favicon.png"
];

// Install and cache essential files
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      cache.addAll(CORE_FILES)
    )
  );

  self.skipWaiting();
});

// Activate and remove older POTFOT caches
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(names =>
      Promise.all(
        names
          .filter(name =>
            name.startsWith("POTFOT-") && name !== CACHE_NAME
          )
          .map(name => caches.delete(name))
      )
    )
  );

  self.clients.claim();
});

// Handle requests
self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  // Pages: network first, cached copy if offline
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache =>
              cache.put(request, copy)
            );
          }
          return response;
        })
        .catch(async () => {
          return (
            await caches.match(request) ||
            await caches.match("/POTFOT/")
          );
        })
    );
    return;
  }

  // Other files: cache first
  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;

      return fetch(request).then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache =>
            cache.put(request, copy)
          );
        }
        return response;
      });
    })
  );
});
