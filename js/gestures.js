// Bevegelser: ark som dras ned, sveip tilbake fra venstre kant, sveip mellom måneder, uker og øvelser, avlesing av grafer, hold inne for å telle, dra planlagte økter, og knappen som vokser til pausen.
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
/** @typedef {{kind:'sheet'|'month'|'graph'|'page'|'step', el:HTMLElement, id:number, x:number, y:number, on:boolean, d:number, at:number, speed:number}} Move */
/** @param {HTMLElement} root @param {{close:(name:string) => void, back:(key:string) => void, month:(n:number) => void, step:(n:number) => void, repeat:(act:string) => void, move:(id:string, day:string) => void}} on */
export function listen(root, on) {
  /** @type {Move|null} */ let g = null, x = 0, frame = 0;
  const press = presses(root, on, () => { g = null; });
  root.addEventListener('pointerdown', (e) => {
    block = false;
    if (!leaving && e.isPrimary && e.button === 0 && e.target instanceof Element && !e.target.closest('.slot[aria-hidden]')) press.down(e, e.target); else press.stop();
    if (g || leaving || !e.isPrimary || !(e.target instanceof Element) || e.target.closest('.slot[aria-hidden]')) return;
    const page = !ANDROID && e.clientX - root.getBoundingClientRect().left <= EDGE ? /** @type {HTMLElement|null} */ (e.target.closest('[data-back]')) : null;
    if (page) { g = { kind: 'page', el: page, id: e.pointerId, x: e.clientX, y: e.clientY, on: false, d: 0, at: e.timeStamp, speed: 0 }; return; }
    const bar = e.target.closest('[data-close] > .bar44'), graph = e.target.closest('[data-graph]'), cal = e.target.closest('[data-swipe]'), step = /** @type {HTMLElement|null} */ (e.target.closest('[data-steps]'));
    const el = /** @type {HTMLElement|null} */ (bar ? bar.parentElement : graph || cal?.querySelector('[data-swiped]') || (e.target === document.activeElement ? null : step));
    if (!el) return;
    g = { kind: bar ? 'sheet' : graph ? 'graph' : cal ? 'month' : 'step', el, id: e.pointerId, x: e.clientX, y: e.clientY, on: false, d: 0, at: e.timeStamp, speed: 0 };
    if (graph) read(g, e.clientX);
  });
  root.addEventListener('pointermove', (e) => {
    if (press.moved(e)) return;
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
    g.el.style.transform = sheet ? `translateY(${Math.max(0, d)}px)` : `translateX(${g.kind === 'page' ? Math.max(0, d) : g.kind === 'step' ? pull(g.el, d) : d * 0.5}px)`;
    const next = g.kind === 'page' && beside(g.el); if (next) next.style.transform = LEFT(Math.max(0, d));
  });
  /** @param {PointerEvent} e */
  const up = (e) => {
    if (press.up(e)) { g = null; return; }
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
    } else if (kind === 'step') {
      const can = Number(el.dataset.steps) & (d < 0 ? 1 : 2), go = !cancel && can && (Math.abs(d) > el.offsetWidth / 4 || fast), at = pull(el, d);
      if (go) return pass(el, at, () => on.step(d < 0 ? 1 : -1));
      if (!still.matches) el.animate([{ transform: `translateX(${at}px)` }, { transform: 'none' }], { duration: 200, easing: 'ease-out' });
    } else {
      const month = root.querySelector('[data-swiped]')?.getAttribute('data-key');
      if (!cancel && (Math.abs(d) > 60 || fast)) on.month(d < 0 ? 1 : -1);
      if (!still.matches && root.querySelector('[data-swiped]')?.getAttribute('data-key') === month) el.animate([{ transform: `translateX(${d * 0.5}px)` }, { transform: 'none' }], { duration: 180, easing: 'ease-out' });
    }
  };
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
}
/** Hvor langt øvelsen følger fingeren. data-steps: 1 når det finnes en neste, 2 når det finnes en forrige. Uten noe å gå til holder den igjen. @param {HTMLElement} el @param {number} d */
const pull = (el, d) => (Number(el.dataset.steps) & (d < 0 ? 1 : 2) ? d : d * 0.2);
/** Øvelsen glir helt ut, og den neste kommer inn fra andre siden. @param {HTMLElement} el @param {number} from @param {() => void} done */
function pass(el, from, done) {
  if (still.matches) return done();
  leaving = true;
  const to = Math.sign(from) * el.offsetWidth, a = el.animate([{ transform: `translateX(${from}px)`, opacity: 1 }, { transform: `translateX(${to}px)`, opacity: 0 }], { duration: Math.max(70, 150 * (1 - Math.abs(from) / el.offsetWidth)), easing: 'ease-in', fill: 'forwards' });
  then(a, () => { done(); a.cancel(); });
}

const REPEAT = /^(step|own-step|min|rest|tpl-plan|intro-kg|intro-reps):/, WAIT = 380;
/** Trykk som holdes: tallene løper, og planlagte økter løftes. @param {HTMLElement} root @param {{repeat:(act:string) => void, move:(id:string, day:string) => void}} on @param {() => void} taken kalles når trykket er blitt til noe annet enn et sveip */
function presses(root, on, taken) {
  let id = -1, x = 0, y = 0, timer = 0, running = false;
  /** @type {{el:HTMLElement, plan:string, box:HTMLElement|null, top:number, day:HTMLElement|null, frame:number, y:number}|null} */ let drag = null;
  const stop = () => { clearTimeout(timer); timer = 0; running = false; id = -1; };
  /** @param {HTMLButtonElement} b @param {number} n */
  const again = (b, n) => {
    if (b.disabled || !b.isConnected || b.closest('.slot[aria-hidden]')) return stop();
    on.repeat(b.getAttribute('data-act') || ''); timer = setTimeout(() => again(b, n + 1), n < 8 ? 110 : 60);
  };
  const place = () => {
    if (!drag) return;
    const { el, box } = drag; if (!el.isConnected) return drop(false);
    // Nær kanten ruller lista med.
    const r = box?.getBoundingClientRect(), low = (r?.bottom ?? innerHeight) - 130, v = !box || !r ? 0 : drag.y > low ? Math.min(9, (drag.y - low) / 8) : drag.y < r.top + 90 ? -Math.min(9, (r.top + 90 - drag.y) / 8) : 0;
    if (v && box) box.scrollTop += v;
    el.style.transform = `translateY(${drag.y - y + (box ? box.scrollTop - drag.top : 0)}px)`;
    const day = /** @type {HTMLElement[]} */ ([...root.querySelectorAll('[data-day]')]).find((d) => { const b = d.getBoundingClientRect(); return drag && drag.y >= b.top - 5 && drag.y <= b.bottom + 5; }) ?? null, ok = day?.dataset.day ? day : null;
    if (ok !== drag.day) { drag.day?.classList.remove('drop'); ok?.classList.add('drop'); drag.day = ok; }
    drag.frame = requestAnimationFrame(place);
  };
  /** @param {boolean} keep */
  function drop(keep) {
    if (!drag) return;
    const { el, plan, day, frame } = drag, from = el.getBoundingClientRect().top; drag = null; cancelAnimationFrame(frame);
    day?.classList.remove('drop'); el.classList.remove('lifted'); el.style.transform = '';
    if (keep && day?.dataset.day && day !== el.closest('[data-day]')) on.move(plan, day.dataset.day);
    const now = root.querySelector(`[data-plan="${CSS.escape(plan)}"]`);
    if (now && !still.matches) now.animate([{ transform: `translateY(${from - now.getBoundingClientRect().top}px)` }, { transform: 'none' }], { duration: 200, easing: 'ease-out' });
  }
  /** @param {HTMLElement} el */
  const lift = (el) => {
    const box = /** @type {HTMLElement|null} */ (el.closest('.screen'));
    timer = 0; taken(); block = true; drag = { el, plan: el.dataset.plan || '', box, top: box?.scrollTop ?? 0, day: null, frame: 0, y };
    try { root.setPointerCapture(id); } catch { /* fingeren er alt løftet */ }
    el.classList.add('lifted'); place();
  };
  root.addEventListener('contextmenu', (e) => { if (e.target instanceof Element && (drag || running || e.target.closest('[data-plan]'))) e.preventDefault(); });
  return {
    stop,
    /** @param {PointerEvent} e @param {Element} t */
    down(e, t) {
      stop(); drop(false);
      const b = /** @type {HTMLButtonElement|null} */ (t.closest('[data-act]')), plan = /** @type {HTMLElement|null} */ (t.closest('.play') ? null : t.closest('[data-plan]'));
      id = e.pointerId; x = e.clientX; y = e.clientY;
      if (b && !b.disabled && REPEAT.test(b.getAttribute('data-act') || '')) timer = setTimeout(() => { running = true; block = true; taken(); again(b, 0); }, WAIT);
      else if (plan) timer = setTimeout(() => lift(plan), WAIT);
    },
    /** Svarer om trykket holdes, og ikke er et sveip. @param {PointerEvent} e */
    moved(e) {
      if (e.pointerId !== id) return false;
      if (drag) { drag.y = e.clientY; return true; }
      const far = Math.hypot(e.clientX - x, e.clientY - y);
      if (running) { if (far > 30) stop(); return true; }
      if (timer && far > 8) stop();
      return false;
    },
    /** @param {PointerEvent} e */
    up(e) {
      if (e.pointerId !== id) return false;
      const was = running || !!drag; stop(); drop(e.type === 'pointerup'); return was;
    },
    dragging: () => !!drag,
  };
}
/** Mens en økt dras, skal ikke siden rulle. Lytteren ligger bare på uka, så den ikke gjør rulling treg ellers. @type {WeakSet<Element>} */ const held = new WeakSet();
/** @param {Element|null} el */
export function holdStill(el) {
  if (!el || held.has(el)) return;
  held.add(el); el.addEventListener('touchmove', (e) => { if (e.cancelable && el.querySelector('.lifted')) e.preventDefault(); }, { passive: false });
}

/** @typedef {{x:number, y:number, w:number, h:number, r:number}} Box */
const BIG = 32; // største hjørne
/** En flate som går fra én plass til en annen. Den er satt sammen av fire hjørner og to rektangler som bare flyttes og skaleres. Da beholder hjørnene formen, og ingenting tegnes på nytt underveis. @param {HTMLElement} root @param {Box} from @param {Box} to @param {string} color @param {KeyframeAnimationOptions} o */
function flow(root, from, to, color, o) {
  const w = document.createElement('div'), at = root.getBoundingClientRect(); w.className = 'flow'; w.setAttribute('aria-hidden', 'true'); w.style.color = color;
  const W = Math.max(from.w, to.w), H = Math.max(from.h, to.h);
  /** @param {string} cls @param {number} bw @param {number} bh @param {(b:Box) => number[]} f plass og størrelse */
  const part = (cls, bw, bh, f) => {
    const i = w.appendChild(document.createElement('i')), k = (/** @type {Box} */ b) => { const [x, y, pw, ph] = f(b); return { transform: `translate(${(x - at.left).toFixed(2)}px,${(y - at.top).toFixed(2)}px) scale(${(Math.max(0, pw) / bw).toFixed(4)},${(Math.max(0, ph) / bh).toFixed(4)})` }; };
    i.className = cls; i.style.width = `${bw}px`; i.style.height = `${bh}px`; i.animate([k(from), k(to)], o);
  };
  part('', W, H, (b) => [b.x, b.y + b.r, b.w, b.h - 2 * b.r]); part('', W, H, (b) => [b.x + b.r, b.y, b.w - 2 * b.r, b.h]);
  for (const [px, py] of [[0, 0], [1, 0], [0, 1], [1, 1]]) part('c', 2 * BIG, 2 * BIG, (b) => [b.x + px * (b.w - 2 * b.r), b.y + py * (b.h - 2 * b.r), 2 * b.r, 2 * b.r]);
  root.appendChild(w); return w;
}
/** @param {Element} el @param {number} r @returns {Box} */
const box = (el, r) => { const b = el.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, r: Math.min(r, b.width / 2, b.height / 2) }; };
/** Flaten tones bort når det som ligger under er på plass. @param {HTMLElement} w @param {number} delay @param {number} ms */
const fade = (w, delay, ms) => { w.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, delay, fill: 'forwards' }).finished.catch(() => {}).then(() => w.remove()); };
const EASE = 'cubic-bezier(.3,.7,.1,1)', TIME = 340;

/** Knappen vokser til pausen. @param {HTMLElement} root @param {Box} from der knappen var */
export function grow(root, from) {
  const ps = /** @type {HTMLElement|null} */ (root.querySelector('.slot:not([aria-hidden]) .ps')), fall = ps?.querySelector('.ps-f'); if (!ps || !fall || still.matches) return;
  const p = box(ps, BIG), top = Math.min(p.y + p.h - 80, Math.max(p.y, fall.getBoundingClientRect().top));
  // Den går litt under skjermen, så hjørnene nederst ikke synes.
  const w = flow(root, from, { x: p.x, y: top, w: p.w, h: p.y + p.h - top + 40, r: BIG }, 'var(--ac)', { duration: TIME, easing: EASE, fill: 'both' });
  ps.animate([{ opacity: 0 }, { opacity: 0 }], { duration: TIME }); fade(w, TIME, 160);
}
export const boxOf = (/** @type {Element} */ el) => box(el, BIG);
/** Figuren følger med flaten. @param {HTMLElement} root @param {HTMLElement} w @param {Element} pic @param {DOMRect} a @param {DOMRect} b @param {KeyframeAnimationOptions} o */
function carry(root, w, pic, a, b, o) {
  const c = /** @type {SVGElement} */ (pic.cloneNode(true)), at = root.getBoundingClientRect(), size = Math.max(a.width, b.width), k = (/** @type {DOMRect} */ r) => ({ transform: `translate(${r.left - at.left}px,${r.top - at.top}px) scale(${(r.width / size).toFixed(4)})` });
  c.setAttribute('width', String(size)); c.setAttribute('height', String(size)); w.appendChild(c); c.animate([k(a), k(b)], o);
}
/** En mørk flate mellom de to sidene, så de aldri synes samtidig. Den kommer, siden byttes under den, og den går. @param {HTMLElement} w @param {number} full når den er helt tett @param {number} ms når den er borte */
function dip(w, full, ms) {
  const b = document.createElement('b'); w.prepend(b);
  b.animate([{ opacity: 0 }, { opacity: 1, offset: full / ms }, { opacity: 1, offset: (full + 30) / ms }, { opacity: 0 }], { duration: ms, fill: 'both' });
}
/** Søylen på Oversikt vokser til feltet øverst på økten. Kalles etter at økten er tegnet. @param {HTMLElement} root @param {HTMLElement} bar @param {Box} from @param {DOMRect|undefined} fig der figuren var */
export function openBar(root, bar, from, fig) {
  const page = /** @type {HTMLElement|null} */ (root.querySelector('.slot:not([aria-hidden]) .detail.hd')), hero = page?.querySelector('.hero'); if (!page || !hero || still.matches) return;
  const o = { duration: TIME + 20, delay: 30, easing: EASE, fill: /** @type {FillMode} */ ('both') };
  // Siden står stille og tones inn, i stedet for å gli inn fra høyre. Målene tas før det, mens den ikke flytter seg.
  const slide = page.getAnimations(); slide.forEach((a) => a.cancel());
  const to = box(hero, BIG), pic = hero.querySelector('.hero-n > svg'), w = flow(root, { ...from, r: 14 }, to, getComputedStyle(bar).getPropertyValue('--c'), o), mine = bar.querySelector('svg');
  if (mine && fig && pic) carry(root, w, mine, fig, pic.getBoundingClientRect(), o);
  // Siden byttes når den mørke flaten er tett. Feltet på siden er skjult til flaten som vokser, har dekket det.
  dip(w, 110, 330); page.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 120 }); hero.animate([{ opacity: 0 }, { opacity: 0 }], { duration: o.duration + o.delay }); fade(w, o.duration + o.delay, 140);
}
/** Feltet krymper tilbake til søylen. Svarer nei når det ikke lar seg gjøre, og da glir siden ut som vanlig. @param {HTMLElement} root @param {HTMLElement} page @param {HTMLElement|null} bar @param {() => void} done */
export function closeBar(root, page, bar, done) {
  const hero = page.querySelector('.hero'), r = bar?.getBoundingClientRect(), h = hero?.getBoundingClientRect();
  if (leaving || still.matches || !bar || !hero || !r?.width || !h || h.top < -40 || r.top < 0 || r.bottom > innerHeight) return false;
  leaving = true;
  const o = { duration: 300, delay: 50, easing: 'cubic-bezier(.4,0,.1,1)', fill: /** @type {FillMode} */ ('both') }, w = flow(root, box(hero, BIG), { ...box(bar, BIG), r: 14 }, getComputedStyle(bar).getPropertyValue('--c'), o), pic = hero.querySelector('.hero-n > svg'), mine = bar.querySelector('svg');
  if (pic && mine) carry(root, w, pic, pic.getBoundingClientRect(), mine.getBoundingClientRect(), o);
  w.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 60, fill: 'backwards' });
  hero.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 400, delay: 60 }); dip(w, 120, 340);
  const a = page.animate([{ opacity: 1 }, { opacity: 1, offset: 0.99 }, { opacity: 0 }], { duration: 135, fill: 'forwards' });
  then(a, () => { done(); fade(w, 215, 110); });
  return true;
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
