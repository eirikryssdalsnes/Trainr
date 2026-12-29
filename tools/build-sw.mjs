// Lager sw.js med liste over alle filene og en versjon regnet ut fra innholdet. Kjør før hver publisering.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const walk = (d) => readdirSync(root + d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
const files = ['index.html', 'manifest.webmanifest', ...['css', 'icons', 'js'].flatMap(walk), 'supabase/functions/garmin/map.js', 'supabase/functions/garmin/fit.js'].sort();
// Alle modulene hentes samtidig ved oppstart, i stedet for etter hverandre.
const page = readFileSync(root + 'index.html', 'utf8'), mods = files.filter((f) => f.endsWith('.js') && f !== 'js/app.js' && !/\/watch\/(tls|tunnel)|garmin\/fit/.test(f));
export const html = page.replace(/(<!-- moduler -->)[^]*?(<!-- \/moduler -->)/, (_, a, b) => `${a}${mods.map((f) => `<link rel="modulepreload" href="${f}">`).join('')}${b}`);
if (process.argv[1] === fileURLToPath(import.meta.url) && html !== page) writeFileSync(root + 'index.html', html);
const h = createHash('sha256');
for (const f of files) h.update(f).update(readFileSync(root + f));
export const source = `// Laget av tools/build-sw.mjs. Ikke endre for hånd.
const VERSION = 'trainr-${h.digest('hex').slice(0, 12)}';
const FILES = ${JSON.stringify(['./', ...files.filter((f) => f !== 'index.html')])};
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
`;
if (process.argv[1] === fileURLToPath(import.meta.url)) { writeFileSync(root + 'sw.js', source); console.log(files.length + ' filer'); }
