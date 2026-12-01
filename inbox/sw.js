/* My Inbox: alerts from Precious Gift and Harmony, even when the app is closed */
var CACHE = 'my-inbox-v1';
var SHELL = ['./', './index.html', './icon-192.png', './badge-96.png', './apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).catch(function () {}));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// Network first (always fresh data), cached shell when offline
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var u = new URL(e.request.url);
  if (u.origin !== self.location.origin) return;
  e.respondWith(fetch(e.request).then(function (r) {
    if (r.ok && SHELL.some(function (s) { return u.href === new URL(s, self.registration.scope).href; })) {
      var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
    }
    return r;
  }).catch(function () {
    return caches.match(e.request).then(function (r) { return r || caches.match('./'); });
  }));
});

function target(url) {
  // Precious alerts point to /staff/#req-<id>, Harmony alerts to /office/#req-<id>
  var u = String(url || ''), m = u.match(/#req-([A-Za-z0-9-]+)/);
  var site = /staff/.test(u) ? 'p' : (/office/.test(u) ? 'h' : '');
  return new URL(m && site ? './#' + site + '-' + m[1] : './', self.registration.scope).href;
}

self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  var title = d.title || 'New tour request';
  e.waitUntil(
    self.registration.showNotification(title, {
      body: d.body || 'Open the back office to see the details.',
      icon: 'icon-192.png',
      badge: 'badge-96.png',
      tag: d.tag || 'inbox',
      renotify: true,
      requireInteraction: true,
      vibrate: [200, 100, 200, 100, 400],
      timestamp: Date.now(),
      data: { url: target(d.url) }
    }).then(function () {
      return self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    }).then(function (cs) { cs.forEach(function (c) { c.postMessage({ type: 'inbox-push' }); }); })
  );
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) {
      if (cs[i].url.indexOf(self.registration.scope) === 0) {
        return cs[i].focus().then(function (c) { return c.navigate ? c.navigate(url) : c; });
      }
    }
    return self.clients.openWindow(url);
  }));
});
