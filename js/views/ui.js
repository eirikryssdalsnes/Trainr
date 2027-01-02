// Felles byggeklosser for visningene.
import { esc, num, setsText } from '../format.js';
import { kmShown, working, sportOf } from '../calc.js';
import { DAYS, weekday, daysBetween, shortDate } from '../dates.js';
import { I } from '../data/icons.js';
import { mostlyLegs } from '../data/program.js';
import { isCardio, sportIcon } from '../data/sports.js';
import { templateById, templateIcon, titleOf } from '../state.js';
import { ANDROID, IOS } from '../platform.js';
/** @typedef {import('../calc.js').Workout} Workout */
/** @typedef {import('../data/icons.js').Icon} Icon */

/** @param {Icon|undefined} i @param {number} size */
export const pic = (i, size) => { const x = i || I.egen; return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="gear"><path d="${x.e}" stroke-width="2.6"></path><path d="${x.p}" stroke-width="4.6"></path></g><path d="${x.b}" stroke-width="4.4"></path><circle cx="${x.hx}" cy="${x.hy}" r="${x.hr}" fill="currentColor" stroke="none"></circle></svg>`; };
/** @param {string} d @param {number} [size] @param {number} [w] */
export const line = (d, size = 20, w = 2.6) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"></path></svg>`;
export const D = { left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', down: 'M5 9l7 7 7-7', close: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', check: 'M5 12.5l4.5 5L19 6.5' };
export const play = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"></path></svg>';
/** Varsel på en hard løpetur. */
export const CLASH = `<span class="clash">${line('M12 7v6.500M12 17v.01', 16, 3)}Tung beinøkt dagen før</span>`;
/** Stjerna for favoritter. */
export const STAR = 'M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z';
/** Figuren til en økt, i fargen til typen. @param {Icon|undefined} i @param {number} [size] */
export const fig = (i, size = 44) => `<span class="fig">${pic(i, size)}</span>`;
/** Navn som rettes rett på, uten boks. Teksten bak feltet holder bredden. @param {string} field @param {string} v @param {number} max @param {string} [hint] @param {string} [label] */
export const nameField = (field, v, max, hint = 'Navn', label = 'Navn') => `<span class="nf"><span aria-hidden="true">${esc(v || hint)}</span><input data-input="${field}" aria-label="${label}" maxlength="${max}" autocomplete="off" enterkeyhint="done" placeholder="${esc(hint)}" value="${esc(v)}"></span>`;
/** Ark nederst på skjermen. @param {string} title @param {string} sub @param {string} close @param {string} body @param {string} cls */
export const sheet = (title, sub, close, body, cls) => `<div class="shade" data-outside="${close}"><div class="sheet ${cls}" data-close="${close}" role="dialog" aria-modal="true" aria-label="${title}"><div class="bar44 p0">${round(close, 'Lukk', D.close, 's3')}<div class="mid"><div class="t17">${title}</div><div class="s14">${sub}</div></div></div>${body}</div></div>`;
/** @param {string} act @param {string} label @param {string} d @param {string} [cls] */
export const round = (act, label, d, cls = '') => `<button class="round ${cls}" data-act="${act}" aria-label="${label}">${line(d)}</button>`;

/** Det som ble trent, går foran den faste økten. Uten øvelser, som fra klokka og i ukeplanen, brukes navnet. @param {Workout} w */
const strengthIcon = (w) => { const t = templateById(w.templateId), ids = (w.exercises ?? []).map((e) => e.id); return mostlyLegs(ids) || (!ids.length && /\b(bein|ben\b|benøkt|legs?\b|knebøy|squats?\b)/i.test(w.name)) ? 'bein' : t ? templateIcon(t) : 'overkropp'; };
/** @param {Workout} w */
export const workoutIcon = (w) => (w.type === 'lop' ? I.lop : w.type === 'annet' ? I[sportIcon(sportOf(w))] : I[strengthIcon(w)]);
/** Fargen på en økt: styrke er leire, kondisjon er blå, og resten er grønt. @param {Workout} w */
export const colorOf = (w) => (w.type === 'annet' && isCardio(sportIcon(sportOf(w)), sportOf(w)) ? 'lop' : w.type);
/** @param {Workout} w */
export const setCount = (w) => w.exercises.reduce((a, e) => a + working(e.sets).length, 0);
/** Svømming vises i meter. @param {Workout} w */
const inMeters = (w) => w.type === 'annet' && sportIcon(sportOf(w)) === 'svom';
/** Det ene tallet som vises om økten: sett, km, meter eller minutter. @param {Workout} w */
export const headline = (w) => { const km = kmShown(w); return w.type === 'styrke' && w.exercises.length ? [String(setCount(w)), 'sett'] : km ? (inMeters(w) ? [num(Math.round(km * 1000)), 'm'] : [num(km), 'km']) : [String(Math.max(1, Math.round(w.durationSec / 60))), 'min']; };
/** @param {string} date @param {string} today */
export const when = (date, today) => { const n = daysBetween(date, today); return n === 0 ? 'I dag' : n < 7 ? DAYS[weekday(date)] : shortDate(date); };
/** Store ord øverst, som bytter hva siden viser. @param {[string, string, boolean][]} list navn, handling og om det er valgt */
export const words = (list) => `<h1 class="words">${list.map(([l, act, on]) => `<button class="${on ? 'on' : ''}" data-act="${act}" aria-pressed="${on}">${l}</button>`).join('')}</h1>`;
/** Navnet på en øvelse der det er trangt. Lange ord deles der de er satt sammen, så det ikke blir «bicep-scurl». @param {string} name */
export const soft = (name) => esc(name).replace(/([a-zæøå]{3})(curl|press|roing|flyes|knebøy|markløft|hevinger|crunch|rotasjon|abduksjon|adduksjon|planke)/gi, '$1\u00ad$2');
/** '55 min' eller '1 t 24 min'. En enkelt økt vises i minutter opp til 100. @param {number} m @param {number} [most] */
export const mins = (m, most = 100) => (m < most ? `${m} min` : `${Math.floor(m / 60)} t${m % 60 ? ` ${m % 60} min` : ''}`);
/** Det samme med store tall og små enheter. Brukes overalt der timer og minutter er et stort tall. @param {number} m @param {number} [most] */
export const bigMins = (m, most = 60) => { const h = m < most ? 0 : Math.floor(m / 60), r = m - h * 60; return `<i class="tm">${h ? `${h}<small>t</small>` : ''}${r || !h ? `${r}<small>min</small>` : ''}</i>`; };
/** Minuttene en økt varte. @param {Workout} w */
export const minutesOf = (w) => Math.max(1, Math.round(w.durationSec / 60));
/** En økt som er gjort, fylt med fargen til typen. @param {Workout} w @param {string} mark ikonet til høyre */
export const block = (w, mark) => { const [big, unit] = headline(w); return `<button class="block done t-${colorOf(w)}" data-act="open:${w.id}">${fig(workoutIcon(w))}<span class="grow"><b>${esc(titleOf(w))}</b><span>${unit === 'min' ? '' : `${big} ${unit}, `}${mins(minutesOf(w))}</span></span>${mark}</button>`; };
/** Tid i pulssone 1 til 5: én søyle delt etter tid, lysere jo høyere sone. @param {number[]} z */
export function zoneBars(z) {
  const sum = z.reduce((a, b) => a + b, 0) || 1, t = (/** @type {number} */ s) => { const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)} t${m % 60 ? ' ' + m % 60 : ''}` : `${m} min`; };
  const hi = Math.max(...z) || 1, says = (/** @type {number} */ i) => `Sone ${i + 1}: ${t(z[i])}`;
  if (globalThis.ALT === 2) return `<div class="zn-t">${z.map((v, i) => `<div class="nt-r"><span><i class="z${i + 1}"></i>Sone ${i + 1}</span><b>${t(v)}</b><b>${Math.round(v / sum * 100)} %</b></div>`).reverse().join('')}</div>`;
  return `<div class="zn" role="img" aria-label="${z.map((_, i) => says(i)).join(', ')}">${z.map((v, i) => `<div><b>${v ? t(v) : '–'}</b><i class="z${i + 1}${v ? '' : ' nil'}" style="height:${v ? Math.max(6, Math.round(v / hi * 96)) : 3}px"></i><span>${i + 1}</span></div>`).join('')}</div>`;
}
/** Appens merke, på velkomst og hjemskjerm. */
export const logo = () => `<div class="i-app"><span>${line('M8 12h8M8 6.500v11M16 6.500v11M4.500 9v6M19.500 9v6', 52, 3.4)}</span></div>`;
/** Steg ved siden av hverandre. Toppen står stille, og bare innholdet glir. Det forrige steget ligger klart til venstre, så det følger med når man sveiper tilbake.
 * @param {{key:string, step:number, count:number, dir:number, back:string, close:string, first:boolean, cover?:boolean, swipe?:boolean}} o first: om det første steget kan gå tilbake. cover: det første er en forside, som ikke telles, og som man ikke kommer tilbake til. swipe: det neste steget ligger klart til høyre, så man kan sveipe @param {(i:number) => string} body */
export function stack(o, body) {
  const i = o.step, fwd = o.dir > 0, n = o.count - (o.cover ? 1 : 0), at = i + (o.cover ? 0 : 1), back = ` data-back="${o.back}"`, prev = i > (o.cover ? 1 : 0), more = !!o.swipe && i < o.count - 1, off = IOS || ANDROID ? 'aria-hidden="true"' : 'inert';
  const one = (/** @type {number} */ k, /** @type {string} */ attrs) => `<div data-key="${o.key}-${k}"${attrs}>${body(k)}</div>`;
  return `<div class="full detail guide${!i && fwd ? ' page' : ''}" data-key="${o.key}"${!i && o.first ? back : ''} data-exit="${o.close}"><div class="bar44">${prev || o.first ? round(o.back, 'Tilbake', D.left) : '<span></span>'}${at ? `<div class="dots" role="img" aria-label="Steg ${at} av ${n}">${Array.from({ length: n }, (_, k) => `<i class="${k < at ? 'on' : ''}"></i>`).join('')}</div>` : '<span></span>'}${round(o.close, 'Lukk', D.close)}</div>
  <div class="g-view">${i ? one(i - 1, ` class="g-step under${fwd ? ' go' : ''}" ${off}`) : ''}${one(i, ` class="g-step${i && fwd ? ' push' : ''}"${prev ? back : ''}${o.swipe ? ` data-turn="${(more ? 1 : 0) + (prev ? 2 : 0)}"` : ''}`)}${more ? one(i + 1, ` class="g-step ahead" ${off}`) : ''}</div></div>`;
}
export { esc, num, setsText };
