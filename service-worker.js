
const CACHE_NAME = "youre-up-v1.1";

const FILES_TO_CACHE = [
    "./",
    "./index.html",
    "./manifest.json",
    "./icon-192.png",
    "./icon-512.png"
];

// Install and cache app files

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(FILES_TO_CACHE))
            .then(() => self.skipWaiting())
    );
});

// Remove old versions of the cache

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys
                    .filter(key =>
                        key.startsWith("youre-up-") &&
                        key !== CACHE_NAME
                    )
                    .map(key => caches.delete(key))
            )
        ).then(() => self.clients.claim())
    );
});

// Load latest files when online.
// Use cached files when offline.

self.addEventListener("fetch", event => {

    if (
        event.request.method !== "GET" ||
        new URL(event.request.url).origin !== self.location.origin
    ) {
        return;
    }

    event.respondWith(
        fetch(event.request)
            .then(response => {

                if (!response.ok) {
                    return response;
                }

                const copy = response.clone();

                event.waitUntil(
                    caches.open(CACHE_NAME)
                        .then(cache =>
                            cache.put(event.request, copy)
                        )
                        .catch(() => {})
                );

                return response;

            })
            .catch(async () => {

                const cached = await caches.match(event.request);

                if (cached) {
                    return cached;
                }

                if (event.request.mode === "navigate") {
                    const fallback = await caches.match("./index.html");

                    if (fallback) {
                        return fallback;
                    }
                }

                return Response.error();

            })
    );
});
