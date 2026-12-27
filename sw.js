// Laget av tools/build-sw.mjs. Ikke endre for hånd.
const VERSION = 'trainr-3dfdf185560c';
const FILES = ["./","css/app.css","icons/trainr-180.png","icons/trainr-192.png","icons/trainr-512.png","js/account.js","js/app.js","js/calc.js","js/data/avatars.js","js/data/icons.js","js/data/program.js","js/dates.js","js/db.js","js/device.js","js/format.js","js/gestures.js","js/health.js","js/morph.js","js/state.js","js/sync/api.js","js/sync/config.js","js/sync/sync.js","js/views/account.js","js/views/overlays.js","js/views/tabs.js","js/views/ui.js","manifest.webmanifest"];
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
    return (await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })) || fetch(e.request);
  })());
});
