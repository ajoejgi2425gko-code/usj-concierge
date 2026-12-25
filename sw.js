const CACHE_NAME = 'usj-concierge-v2.0.0-refresh1-audit1-guide1-full1-read2-safe3-plan1';
const CORE_ASSETS = ['./app.js', './index.html', './style.css', './manifest.webmanifest', './kotora-192.png', './kotora-512.png', './studio.png'];
const scope = self.registration.scope;
const assets = new Set(CORE_ASSETS.map(path => new URL(path, scope).href));

self.addEventListener('install', event => {
  const requests = [...assets].map(url => new Request(url, {cache: 'reload'}));
  event.waitUntil(caches.open(CACHE_NAME)
    .then(cache => cache.addAll(requests))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys
      .filter(key => key.startsWith('usj-concierge-') && key !== CACHE_NAME)
      .map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;
  const url = new URL(request.url);
  url.search = '';
  // The directory and index.html share one offline copy.
  const key = url.href === scope ? new URL('index.html', scope).href : url.href;
  if (!assets.has(key)) return;
  event.respondWith((async () => {
    let response;
    try {
      response = await fetch(request, {cache: 'no-cache'});
    } catch {
      return (await caches.match(key, {cacheName: CACHE_NAME})) || Response.error();
    }
    if (response.status === 200 && !response.redirected) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(key, copy)).catch(() => {}));
    }
    return response;
  })());
});
