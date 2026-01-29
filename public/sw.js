// Service Worker for KFUEIT Community PWA
const CACHE_NAME = "kfueit-community-v2";
const STATIC_ASSETS = ["/", "/manifest.json", "/icon.svg", "/offline.html"];

// Install event - cache essential files
self.addEventListener("install", (event) => {
  console.log("[Service Worker] Installing...");
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log("[Service Worker] Caching static assets");
      return cache.addAll(STATIC_ASSETS);
    }),
  );
  // Force the waiting service worker to become the active service worker
  self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener("activate", (event) => {
  console.log("[Service Worker] Activating...");
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log("[Service Worker] Deleting old cache:", cacheName);
            return caches.delete(cacheName);
          }
        }),
      );
    }),
  );
  // Take control of all clients immediately
  self.clients.claim();
});

// Fetch event - network-first strategy with offline fallback
self.addEventListener("fetch", (event) => {
  // Only handle GET requests
  if (event.request.method !== "GET") {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Clone the response before caching
        const responseClone = response.clone();

        // Cache successful responses
        if (response.status === 200) {
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }

        return response;
      })
      .catch(() => {
        // If network fails, try to serve from cache
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }

          // For navigation requests (HTML pages), show the offline page
          if (event.request.mode === "navigate") {
            return caches.match("/offline.html");
          }

          // For other requests (API, images, etc.), return a proper error response
          return new Response(
            JSON.stringify({ error: "Offline - Content not available" }),
            {
              status: 503,
              statusText: "Service Unavailable",
              headers: new Headers({
                "Content-Type": "application/json",
              }),
            },
          );
        });
      }),
  );
});

// Push notification handler
self.addEventListener("push", (event) => {
  if (!event.data) {
    console.log("[SW] Push event without data");
    return;
  }

  try {
    const data = event.data.json();
    const { title, message, link, type } = data;

    const options = {
      body: message,
      icon: "/icon.svg",
      badge: "/icon.svg",
      vibrate: [200, 100, 200],
      tag: type || "notification",
      data: { url: link || "/" },
      requireInteraction: false,
      actions: link
        ? [
            {
              action: "open",
              title: "View",
            },
          ]
        : [],
    };

    event.waitUntil(self.registration.showNotification(title, options));
    console.log(`[SW] Push notification displayed: ${title}`);
  } catch (error) {
    console.error("[SW] Error handling push event:", error);
  }
});

// Notification click handler
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const urlToOpen = event.notification.data?.url || "/";

  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        // Check if there's already a window open
        for (const client of clientList) {
          if (client.url === urlToOpen && "focus" in client) {
            return client.focus();
          }
        }
        // If no window is open, open a new one
        if (clients.openWindow) {
          return clients.openWindow(urlToOpen);
        }
      }),
  );
});
