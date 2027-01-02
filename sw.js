// Laget av tools/build-sw.mjs. Ikke endre for hånd.
const VERSION = 'trainr-6c37468e5b8e';
const FILES = ["./","css/app.css","icons/trainr-180.png","icons/trainr-192.png","icons/trainr-512.png","js/account.js","js/app.js","js/back.js","js/calc.js","js/data/avatars.js","js/data/body.js","js/data/film.js","js/data/how.js","js/data/icons.js","js/data/muscles.js","js/data/program.js","js/data/sports.js","js/dates.js","js/db.js","js/device.js","js/film.js","js/form.js","js/format.js","js/gestures.js","js/health.js","js/illness.js","js/insight.js","js/intro.js","js/morph.js","js/pause.js","js/place.js","js/platform.js","js/state.js","js/superset.js","js/sync/api.js","js/sync/config.js","js/sync/sync.js","js/views/account.js","js/views/exercise.js","js/views/graph.js","js/views/illness.js","js/views/install.js","js/views/intro.js","js/views/overlays.js","js/views/strength.js","js/views/tabs.js","js/views/ui.js","js/views/watch.js","js/vo2.js","js/watch/brands.js","js/watch/garmin.js","js/watch/problem.js","js/watch/tls.js","js/watch/tunnel.js","js/watch/watch.js","js/watch/weather.js","manifest.webmanifest","supabase/functions/garmin/fit.js","supabase/functions/garmin/map.js"];
// Alle filene hentes ferske før en ny versjon tas i bruk, så to versjoner aldri blandes.
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(VERSION);
  await c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })));
  await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('trainr-') && k !== VERSION) await caches.delete(k);
  await self.clients.claim();
})()));
// Pausen er over. iPhone krever at et varsel alltid vises. Android slipper når appen er åpen likevel.
self.addEventListener('push', (e) => e.waitUntil((async () => {
  const n = (() => { try { return e.data.json().notification; } catch { return null; } })() ?? { title: 'Pausen er over', tag: 'pause' };
  if (/Android/.test(navigator.userAgent) && (await self.clients.matchAll({ type: 'window' })).some((c) => c.visibilityState === 'visible')) return;
  await self.registration.showNotification(n.title, { tag: n.tag, renotify: true, icon: 'icons/trainr-192.png', vibrate: [200, 100, 200] });
})()));
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => { const c = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).find((x) => x.url.startsWith(self.registration.scope)); return c ? c.focus() : self.clients.openWindow('./'); })());
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    return (await c.match(e.request.mode === 'navigate' && !e.request.url.includes('/personvern/') ? './' : e.request, { ignoreSearch: true })) || fetch(e.request);
  })());
});
