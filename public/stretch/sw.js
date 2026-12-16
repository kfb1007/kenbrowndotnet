/* Offline cache for /stretch/ (Back Stretching Routines). The page's CSS and JS
   have hashed names, so this caches whatever the page loads as it loads it:
   pages network-first, everything else cache-first. Bump CACHE to drop old copies. */
var CACHE = 'back-routine-v7';
var PRECACHE = [
  '/stretch/',
  '/stretch/manifest.webmanifest',
  '/stretch/icons/icon-192.png',
  '/stretch/icons/icon-512.png',
  '/stretch/img/p1.webp', '/stretch/img/p2.webp', '/stretch/img/p3.webp', '/stretch/img/p4.webp',
  '/stretch/img/p5.webp', '/stretch/img/p6.webp', '/stretch/img/p7.webp'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(PRECACHE); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function put(req, res) {
  if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
  return res;
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (res) { return put(req, res); }).catch(function () {
      return caches.match(req).then(function (hit) { return hit || caches.match('/stretch/'); });
    }));
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) {
    return hit || fetch(req).then(function (res) { return put(req, res); });
  }));
});
