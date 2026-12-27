/* NOS CV TV – service worker : application installable et page hors connexion */
var VERSION = 'ncv-v1';
var BASE = ['/hors-ligne.html', '/assets/polices.css', '/assets/charte-graphique.css', '/assets/symbole.svg', '/assets/favicon-192.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(BASE).catch(function () {}); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== VERSION; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/(createurs|medias|depots)\//.test(u.pathname) || /\.(php|mp4|mp3|webm|m4a)$/i.test(u.pathname) || r.headers.has('range')) return;
  if (r.mode === 'navigate' || /\.html$/.test(u.pathname) || u.pathname === '/') {
    // Pages : le réseau d'abord, la copie si pas de connexion
    e.respondWith(fetch(r).then(function (res) {
      var copie = res.clone(); caches.open(VERSION).then(function (c) { c.put(r, copie); }); return res;
    }).catch(function () { return caches.match(r).then(function (m) { return m || caches.match('/hors-ligne.html'); }); }));
    return;
  }
  if (/\.(css|js|woff2|png|jpe?g|webp|svg|ico)$/i.test(u.pathname)) {
    // Fichiers : la copie d'abord, mise à jour en arrière-plan
    e.respondWith(caches.open(VERSION).then(function (c) {
      return c.match(r).then(function (m) {
        var reseau = fetch(r).then(function (res) { if (res.ok) c.put(r, res.clone()); return res; }).catch(function () { return m; });
        return m || reseau;
      });
    }));
  }
});
