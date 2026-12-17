
/*
=========================================================
 TOMMY SHELBY AI V54
 SERVICE WORKER
=========================================================
*/

const CACHE_NAME = "tommy-shelby-v54-shell-v1";

const APP_FILES = [
    "/",
    "/index.html",
    "/manifest.json"
];

// =========================================================
// INSTALL
// =========================================================

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(APP_FILES))
            .then(() => self.skipWaiting())
    );
});

// =========================================================
// ACTIVATE
// =========================================================

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys()
            .then(keys =>
                Promise.all(
                    keys
                        .filter(key => key !== CACHE_NAME)
                        .map(key => caches.delete(key))
                )
            )
            .then(() => self.clients.claim())
    );
});

// =========================================================
// FETCH
// =========================================================

self.addEventListener("fetch", event => {
    const request = event.request;

    // Only handle GET requests.
    if (request.method !== "GET") {
        return;
    }

    const url = new URL(request.url);

    // Never cache AI API requests.
    if (
        url.pathname.startsWith("/api/") ||
        url.origin !== self.location.origin
    ) {
        return;
    }

    // HTML app shell: network first.
    if (
        request.mode === "navigate" ||
        url.pathname === "/" ||
        url.pathname.endsWith(".html")
    ) {
        event.respondWith(
            fetch(request)
                .then(response => {
                    if (response.ok) {
                        const copy = response.clone();

                        caches.open(CACHE_NAME)
                            .then(cache =>
                                cache.put(request, copy)
                            );
                    }

                    return response;
                })
                .catch(async () => {
                    const cached = await caches.match(request);

                    if (cached) {
                        return cached;
                    }

                    return caches.match("/index.html");
                })
        );

        return;
    }

    // Static files: cache first, update from network.
    event.respondWith(
        caches.match(request)
            .then(cached => {
                const network = fetch(request)
                    .then(response => {
                        if (response.ok) {
                            const copy = response.clone();

                            caches.open(CACHE_NAME)
                                .then(cache =>
                                    cache.put(request, copy)
                                );
                        }

                        return response;
                    });

                return cached || network;
            })
    );
});
          
