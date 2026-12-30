// Oppdaterer siden uten å bytte ut elementer som ikke er endret, så rulling og skrivemarkør blir stående.
import { ANDROID, IOS } from './platform.js';
/** @type {string[]} */ let drawn = [];
/** Tegner hvert lag for seg, og bare det som er endret. covered: laget ligger under et annet og kan ikke trykkes på. html er null for en fane som ikke vises: den skjules, men blir liggende. @param {Element} root @param {{html:string|null, covered?:boolean, alert?:boolean}[]} slots @param {boolean} [all] tegn alt, også når det ser likt ut */
export function renderSlots(root, slots, all) {
  slots.forEach((s, i) => {
    let el = /** @type {HTMLElement} */ (root.children[i]);
    if (!el) { el = document.createElement('div'); el.className = 'slot'; if (s.alert) el.setAttribute('role', 'alert'); root.appendChild(el); }
    const off = s.html === null; if (el.hidden !== off) el.hidden = off;
    if (s.html === null) return;
    cover(el, !!s.covered);
    if (all || drawn[i] !== s.html) { render(el, s.html); drawn[i] = s.html; }
  });
}
/** inert får Safari til å regne ut stilen på alt i laget på nytt, akkurat når noe skal gli. På telefon merkes laget bare, og trykk stoppes i app.js. På PC trengs inert for tastaturet. @param {HTMLElement} el @param {boolean} on */
export function cover(el, on) {
  if ((el.getAttribute('aria-hidden') === 'true') === on) return;
  if (on) { el.setAttribute('aria-hidden', 'true'); if (el.contains(document.activeElement) && document.activeElement instanceof HTMLElement) document.activeElement.blur(); } else el.removeAttribute('aria-hidden');
  if (!IOS && !ANDROID) el.toggleAttribute('inert', on);
}
/** @param {Element} el @param {string} html */
function render(el, html) { const t = document.createElement('template'); t.innerHTML = html; children(el, t.content); }
/** @param {Node} a @param {Node} b */
function children(a, b) {
  const next = [...b.childNodes];
  // Det som har samme nøkkel, flyttes ikke og bygges ikke på nytt, også når noe foran det forsvinner eller kommer til.
  const key = (/** @type {Node|undefined} */ n) => (n instanceof Element ? n.getAttribute('data-key') : null), keep = new Set(next.map(key).filter((k) => k)), had = new Set([...a.childNodes].map(key));
  for (const o of [...a.childNodes]) { const k = key(o); if (k && !keep.has(k)) o.remove(); }
  next.forEach((n, i) => { const k = key(n), o = key(a.childNodes[i]); if (k && !had.has(k) && o && o !== k && keep.has(o)) a.insertBefore(n.cloneNode(false), a.childNodes[i]); });
  while (a.childNodes.length > next.length) a.lastChild?.remove();
  next.forEach((n, i) => {
    const o = a.childNodes[i];
    if (!o) a.appendChild(n);
    else if (o.nodeName !== n.nodeName || (n instanceof Element && o instanceof Element && o.getAttribute('data-key') !== n.getAttribute('data-key'))) a.replaceChild(n, o);
    else if (n instanceof Element && o instanceof Element) node(o, n);
    else if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue;
  });
}
/** @param {Element} o @param {Element} n */
function node(o, n) {
  if (o instanceof HTMLVideoElement) return; // styres av film.js
  for (const { name } of [...o.attributes]) if (!n.hasAttribute(name)) o.removeAttribute(name);
  for (const { name, value } of [...n.attributes]) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
  // data-free: feltet eies av brukeren, for eksempel passord.
  if (o instanceof HTMLInputElement && !o.hasAttribute('data-free')) { const v = n.getAttribute('value') ?? ''; if (o.value !== v) o.value = v; }
  if (o instanceof HTMLTextAreaElement && n instanceof HTMLTextAreaElement) { if (o.value !== n.value) o.value = n.value; return; }
  children(o, n);
}
