
const CACHE_NAME = "forgotten-prophets-v3";

const CORE_FILES = [
  "/forgotten-prophets/",
  "/forgotten-prophets/index.html",
  "/forgotten-prophets/scripts/style.css",
  "/forgotten-prophets/javascript/random-quote-homepage.js",
  "/forgotten-prophets/javascript/sermons.js",
  "/forgotten-prophets/manifest.json",
  "/forgotten-prophets/media/images/favicon/favicon.png"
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

// Activate and remove old caches
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(names =>
      Promise.all(
        names
          .filter(name => name !== CACHE_NAME)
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

  // Only handle your own website
  if (url.origin !== self.location.origin) return;

  // Pages: try internet first, then cached copy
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
            await caches.match("/forgotten-prophets/")
          );
        })
    );
    return;
  }

  // Other files: use cache first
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
