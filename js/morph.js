// Oppdaterer siden uten å bytte ut elementer som ikke er endret, så rulling og skrivemarkør blir stående.
/** @type {string[]} */ let drawn = [];
/** Tegner hvert lag for seg, og bare det som er endret. covered: laget ligger under et annet og kan ikke trykkes på. @param {Element} root @param {{html:string, covered?:boolean, alert?:boolean}[]} slots @param {boolean} [all] tegn alt, også når det ser likt ut */
export function renderSlots(root, slots, all) {
  slots.forEach((s, i) => {
    let el = root.children[i];
    if (!el) { el = document.createElement('div'); el.className = 'slot'; if (s.alert) el.setAttribute('role', 'alert'); root.appendChild(el); }
    if (el.hasAttribute('inert') !== !!s.covered) el.toggleAttribute('inert', !!s.covered);
    if (all || drawn[i] !== s.html) { render(el, s.html); drawn[i] = s.html; }
  });
}
/** @param {Element} el @param {string} html */
function render(el, html) { const t = document.createElement('template'); t.innerHTML = html; children(el, t.content); }
/** @param {Node} a @param {Node} b */
function children(a, b) {
  const next = [...b.childNodes];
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
  for (const { name } of [...o.attributes]) if (!n.hasAttribute(name)) o.removeAttribute(name);
  for (const { name, value } of [...n.attributes]) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
  // data-free: feltet eies av brukeren, for eksempel passord.
  if (o instanceof HTMLInputElement && !o.hasAttribute('data-free')) { const v = n.getAttribute('value') ?? ''; if (o.value !== v) o.value = v; }
  if (o instanceof HTMLTextAreaElement && n instanceof HTMLTextAreaElement) { if (o.value !== n.value) o.value = n.value; return; }
  children(o, n);
}
