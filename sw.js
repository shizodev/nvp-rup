/* Service Worker: офлайн-кэш (stale-while-revalidate). При изменении файлов увеличьте VERSION. */
const VERSION = 'nvp-v1';
const ASSETS = ['./', 'index.html', 'css/style.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png',
  'js/data/program.js', 'js/data/lessons.js', 'js/data/tests.js', 'js/data/extra.js', 'js/core.js', 'js/app.js',
  'js/views/main.js', 'js/views/tests.js', 'js/views/teacher.js',
  'js/trainers/ak.js', 'js/trainers/math.js', 'js/trainers/compass.js', 'js/trainers/range.js', 'js/trainers/signs.js', 'js/trainers/scenarios.js', 'js/trainers/robot.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
