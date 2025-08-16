/* eslint-disable no-restricted-globals */

/**
 * A minimalist service worker. This file registers the service
 * worker for the PWA and handles the install and activate events.
 * It currently does not implement any caching strategies; caching
 * can be added later using Workbox or custom logic. The file path
 * (`/imageframes/sw.js`) is canonical as specified in §7.1.
 */
self.addEventListener('install', (event) => {
  // Activate worker immediately on install
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Default network-first strategy. You can extend this to add
  // caching for offline support.
  event.respondWith(fetch(event.request));
});