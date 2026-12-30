// Filmen på øvelsessiden. Hentes først når siden vises, og ligger på telefonen etterpå. Spilles tre ganger og stopper der den startet.
import { FILMS } from './data/film.js';
const TIMES = 3, WAIT = 340; // siden får gli inn først
const still = matchMedia('(prefers-reduced-motion: reduce)');
/** @type {HTMLVideoElement|null} */ let now = null;
let left = 0, blob = '', on = false;
/** Safari krever at en film kan hentes i biter. Derfor hentes hele fila, som er liten, og spilles fra minnet. @param {string} id */
async function source(id) {
  const file = `film/${id}.mp4`, url = `${file}?v=${FILMS[id]}`;
  try {
    const c = await caches.open('film'); let r = await c.match(url);
    if (!r) {
      r = await fetch(url); if (!r.ok) throw new Error(String(r.status));
      for (const k of await c.keys()) if (k.url.includes(`/${file}?`)) await c.delete(k);
      await c.put(url, r.clone());
    }
    return URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: 'video/mp4' }));
  } catch { return url; }
}
/** Kalles etter hver tegning. Starter filmen når den er ny på skjermen. @param {HTMLElement} root @param {boolean} shown filmen vises, og ikke musklene ved siden av @param {() => void} fail filmen kan ikke hentes, for eksempel uten nett */
export function follow(root, shown, fail) {
  const v = /** @type {HTMLVideoElement|null} */ (root.querySelector('video[data-film]')); 
  if (v === now) {
    if (!v || shown === on) return;
    on = shown; v.pause();
    // Den fortsetter der den var, når den har glidd inn igjen. Er den ferdig, spilles den på nytt.
    if (on && v.src && !still.matches) setTimeout(() => { if (v !== now || !on || !v.paused) return; if (left > 0) v.play().catch(() => {}); else play(); }, WAIT);
    return;
  }
  on = shown;
  now?.pause(); now = v; if (blob) { URL.revokeObjectURL(blob); blob = ''; }
  if (!v) return;
  v.muted = true; left = 0;
  v.addEventListener('error', () => { if (v === now) fail(); });
  v.addEventListener('ended', () => { if (v !== now) return; v.currentTime = 0; if (--left > 0) v.play().catch(() => {}); });
  const ready = source(v.dataset.film || ''), slid = new Promise((r) => setTimeout(r, WAIT));
  ready.then(async (src) => {
    await slid; if (v !== now) { if (src.startsWith('blob:')) URL.revokeObjectURL(src); return; }
    if (src.startsWith('blob:')) blob = src;
    v.src = src; if (on && (left || !still.matches)) play();
  });
}
/** Spiller fra start. Nekter telefonen, for eksempel i strømsparing, blir bildet stående til man trykker. */
export function play() {
  const v = now; if (!v) return;
  left = TIMES; if (!v.src) return;
  if (v.currentTime) v.currentTime = 0;
  v.play().catch(() => { left = 0; });
}
