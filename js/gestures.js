// Bevegelser: ark som dras ned, sveip tilbake fra venstre kant, sveip mellom måneder og avlesing av grafer.
import { ANDROID } from './platform.js';
const still = matchMedia('(prefers-reduced-motion: reduce)');
let leaving = false, block = false, /** @type {(() => void)|null} */ end = null;
/** Er noe på vei ut akkurat nå? */
export const isLeaving = () => leaving;
/** Fullfører det som er på vei ut med en gang. */
export const finishLeaving = () => end?.();
/** Kjører done én gang, når bevegelsen er ferdig eller avbrytes. @param {Animation} a @param {() => void} done */
function then(a, done) { const once = () => { if (end !== once) return; end = null; leaving = false; done(); }; end = once; a.finished.catch(() => {}).then(once); }
/** Klikket som følger etter en bevegelse skal ikke telle. @param {MouseEvent} e */
export const swallow = (e) => { const b = block && e.detail !== 0; block = false; return b; };

/** Lar arket gli ut før det lukkes. @param {HTMLElement} el @param {() => void} done @param {number} [from] */
export function dismiss(el, done, from = 0) {
  if (leaving) return;
  if (still.matches) return done();
  leaving = true;
  const h = el.offsetHeight, o = { duration: Math.max(100, 180 * (1 - from / h)), easing: 'cubic-bezier(.4,0,1,1)', fill: /** @type {FillMode} */ ('forwards') };
  const a = el.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${h}px)` }], o), b = /** @type {HTMLElement} */ (el.closest('[data-outside]')).animate([{ opacity: 1 }, { opacity: 0 }], { ...o, pseudoElement: '::before' });
  then(a, () => { done(); a.cancel(); b.cancel(); });
}
/** Steget til venstre i en veiledning, som glir sammen med det som vises. @param {HTMLElement} el */
const beside = (el) => { const e = el.previousElementSibling; return e instanceof HTMLElement && e.classList.contains('under') ? e : null; };
const LEFT = (/** @type {number} */ n) => `translateX(calc(-100% + ${n}px))`;
/** Lar en side gli ut før den lukkes, mot høyre eller ned.
 * @param {HTMLElement} el @param {() => void} done @param {{from?:number, down?:boolean}} [o] */
export function leave(el, done, { from = 0, down = false } = {}) {
  if (leaving) return;
  const next = beside(el);
  if (still.matches) { el.style.transform = ''; if (next) next.style.transform = ''; return done(); }
  leaving = true;
  const size = down ? el.offsetHeight : el.offsetWidth, at = (/** @type {number} */ n) => `translate${down ? 'Y' : 'X'}(${n}px)`;
  const o = { duration: Math.max(120, (next ? 280 : 220) * (1 - from / size)), easing: from ? 'ease-out' : next ? 'cubic-bezier(.32,.72,0,1)' : 'cubic-bezier(.4,0,.6,1)', fill: /** @type {FillMode} */ ('forwards') };
  const a = el.animate([{ transform: at(from) }, { transform: at(size) }], o), b = next?.animate([{ transform: LEFT(from) }, { transform: LEFT(size) }], o);
  then(a, () => { done(); a.cancel(); b?.cancel(); el.style.transform = ''; if (next) next.style.transform = ''; });
}
const EDGE = 28; // så langt inn fra venstre kant kan sveipet starte. Android har sin egen tilbakebevegelse, se back.js
/** @typedef {{kind:'sheet'|'month'|'graph'|'page', el:HTMLElement, id:number, x:number, y:number, on:boolean, d:number, at:number, speed:number}} Move */
/** @param {HTMLElement} root @param {{close:(name:string) => void, back:(key:string) => void, month:(n:number) => void}} on */
export function listen(root, on) {
  /** @type {Move|null} */ let g = null, x = 0, frame = 0;
  root.addEventListener('pointerdown', (e) => {
    block = false;
    if (g || leaving || !e.isPrimary || !(e.target instanceof Element) || e.target.closest('.slot[aria-hidden]')) return;
    const page = !ANDROID && e.clientX - root.getBoundingClientRect().left <= EDGE ? /** @type {HTMLElement|null} */ (e.target.closest('[data-back]')) : null;
    if (page) { g = { kind: 'page', el: page, id: e.pointerId, x: e.clientX, y: e.clientY, on: false, d: 0, at: e.timeStamp, speed: 0 }; return; }
    const bar = e.target.closest('[data-close] > .bar44'), graph = e.target.closest('[data-graph]'), cal = e.target.closest('[data-swipe]');
    const el = /** @type {HTMLElement|null} */ (bar ? bar.parentElement : graph || cal?.querySelector('[data-swiped]'));
    if (!el) return;
    g = { kind: bar ? 'sheet' : graph ? 'graph' : 'month', el, id: e.pointerId, x: e.clientX, y: e.clientY, on: false, d: 0, at: e.timeStamp, speed: 0 };
    if (graph) read(g, e.clientX);
  });
  root.addEventListener('pointermove', (e) => {
    if (!g || e.pointerId !== g.id) return;
    // Høyst én avlesing per bilde, så grafen følger fingeren jevnt.
    if (g.kind === 'graph') { x = e.clientX; frame ||= requestAnimationFrame(() => { frame = 0; if (g?.kind === 'graph') read(g, x); }); return; }
    const dx = e.clientX - g.x, dy = e.clientY - g.y, sheet = g.kind === 'sheet', d = sheet ? dy : dx;
    if (!g.on) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
      if (sheet ? dy < Math.abs(dx) : g.kind === 'page' ? dx < Math.abs(dy) : Math.abs(dx) < Math.abs(dy)) { g = null; return; }
      g.on = true; try { root.setPointerCapture(g.id); } catch { /* fingeren er alt løftet */ }
    }
    g.speed = (d - g.d) / Math.max(1, e.timeStamp - g.at); g.at = e.timeStamp; g.d = d;
    if (still.matches) return;
    g.el.style.transform = sheet ? `translateY(${Math.max(0, d)}px)` : `translateX(${g.kind === 'page' ? Math.max(0, d) : d * 0.5}px)`;
    const next = g.kind === 'page' && beside(g.el); if (next) next.style.transform = LEFT(Math.max(0, d));
  });
  /** @param {PointerEvent} e */
  const up = (e) => {
    if (!g || e.pointerId !== g.id) return;
    const { kind, el, d, speed, on: moved } = g, cancel = e.type === 'pointercancel'; g = null;
    if (kind === 'graph') return unread(el);
    if (!moved) return;
    block = !cancel; el.style.transform = '';
    const fast = Math.abs(speed) > 0.4 && Math.sign(speed) === Math.sign(d) && Math.abs(d) > 24 && e.timeStamp - 80 < performance.now();
    if (kind === 'page') {
      if (!cancel && d > 0 && (d > el.offsetWidth / 3 || fast)) return leave(el, () => on.back(el.dataset.back || ''), { from: d });
      const next = beside(el); if (next) next.style.transform = '';
      if (!still.matches) { const o = { duration: 180, easing: 'ease-out' }; el.animate([{ transform: `translateX(${Math.max(0, d)}px)` }, { transform: 'none' }], o); next?.animate([{ transform: LEFT(Math.max(0, d)) }, { transform: LEFT(0) }], o); }
    } else if (kind === 'sheet') {
      if (!cancel && d > 0 && (d > 110 || fast)) return dismiss(el, () => on.close(el.dataset.close || ''), d);
      if (!still.matches) el.animate([{ transform: `translateY(${Math.max(0, d)}px)` }, { transform: 'none' }], { duration: 180, easing: 'ease-out' });
    } else {
      const month = root.querySelector('[data-swiped]')?.getAttribute('data-key');
      if (!cancel && (Math.abs(d) > 60 || fast)) on.month(d < 0 ? 1 : -1);
      if (!still.matches && root.querySelector('[data-swiped]')?.getAttribute('data-key') === month) el.animate([{ transform: `translateX(${d * 0.5}px)` }, { transform: 'none' }], { duration: 180, easing: 'ease-out' });
    }
  };
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
}
/** Viser nærmeste punkt, og verdien øverst i kortet. @param {Move} g @param {number} x */
function read(g, x) {
  const pts = /** @type {[number, number, string][]} */ (JSON.parse(g.el.getAttribute('data-graph') || '[]')), r = g.el.getBoundingClientRect(), at = (x - r.left) / r.width * 326;
  const card = g.el.closest('.card'), out = /** @type {HTMLElement|null} */ (card?.querySelector('.delta') ?? null), cur = g.el.querySelector('.cur');
  if (!pts.length || !card || !out || !cur) return;
  const p = pts.reduce((a, b) => (Math.abs(b[0] - at) < Math.abs(a[0] - at) ? b : a));
  out.dataset.was ??= out.textContent || ''; out.textContent = p[2]; card.classList.add('reading');
  cur.querySelector('path')?.setAttribute('d', `M${p[0]} 8V142`); cur.querySelector('circle')?.setAttribute('cx', String(p[0])); cur.querySelector('circle')?.setAttribute('cy', String(p[1]));
}
/** @param {HTMLElement} el */
function unread(el) {
  const card = el.closest('.card'), out = /** @type {HTMLElement|null} */ (card?.querySelector('.delta') ?? null); card?.classList.remove('reading');
  if (out && out.dataset.was !== undefined) { out.textContent = out.dataset.was; delete out.dataset.was; }
}
