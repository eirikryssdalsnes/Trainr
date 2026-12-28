// Laget av tools/build-sw.mjs. Ikke endre for hånd.
const VERSION = 'trainr-39c4e3b34338';
const FILES = ["./","css/app.css","icons/trainr-180.png","icons/trainr-192.png","icons/trainr-512.png","js/account.js","js/app.js","js/back.js","js/calc.js","js/data/avatars.js","js/data/body.js","js/data/icons.js","js/data/muscles.js","js/data/program.js","js/dates.js","js/db.js","js/device.js","js/form.js","js/format.js","js/gestures.js","js/health.js","js/insight.js","js/intro.js","js/morph.js","js/place.js","js/platform.js","js/state.js","js/sync/api.js","js/sync/config.js","js/sync/sync.js","js/views/account.js","js/views/exercise.js","js/views/install.js","js/views/intro.js","js/views/overlays.js","js/views/tabs.js","js/views/ui.js","js/views/watch.js","js/vo2.js","js/watch/brands.js","js/watch/garmin.js","js/watch/problem.js","js/watch/tls.js","js/watch/tunnel.js","js/watch/watch.js","js/watch/weather.js","manifest.webmanifest","supabase/functions/garmin/fit.js","supabase/functions/garmin/map.js"];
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
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    return (await c.match(e.request.mode === 'navigate' && !e.request.url.includes('/personvern/') ? './' : e.request, { ignoreSearch: true })) || fetch(e.request);
  })());
});
