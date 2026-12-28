// Felles byggeklosser for visningene.
import { esc, num, setsText } from '../format.js';
import { working } from '../calc.js';
import { DAYS, weekday, daysBetween, shortDate } from '../dates.js';
import { I } from '../data/icons.js';
import { mostlyLegs } from '../data/program.js';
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
/** Stjerna for favoritter. */
export const STAR = 'M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z';
const INFO = 'M12 3.500a8.500 8.500 0 1 0 0 17a8.500 8.500 0 0 0 0-17M12 11v5M12 7.800v.01';
/** Knappen som åpner forklaringen ved Trender. */
export const info = () => `<button class="info" data-act="explain" aria-label="Forklaring">${line(INFO, 22, 2)}</button>`;
/** Figuren til en økt, i fargen til typen. @param {Icon|undefined} i @param {number} [size] */
export const fig = (i, size = 44) => `<span class="fig">${pic(i, size)}</span>`;
/** Ark nederst på skjermen. @param {string} title @param {string} sub @param {string} close @param {string} body @param {string} cls */
export const sheet = (title, sub, close, body, cls) => `<div class="shade" data-outside="${close}"><div class="sheet ${cls}" data-close="${close}" role="dialog" aria-modal="true" aria-label="${title}"><div class="bar44 p0">${round(close, 'Lukk', D.close, 's3')}<div class="mid"><div class="t17">${title}</div><div class="s14">${sub}</div></div></div>${body}</div></div>`;
/** @param {string} act @param {string} label @param {string} d @param {string} [cls] */
export const round = (act, label, d, cls = '') => `<button class="round ${cls}" data-act="${act}" aria-label="${label}">${line(d)}</button>`;

/** Det som ble trent, går foran den faste økten. Uten øvelser, som fra klokka og i ukeplanen, brukes navnet. @param {Workout} w */
const strengthIcon = (w) => { const t = templateById(w.templateId), ids = (w.exercises ?? []).map((e) => e.id); return mostlyLegs(ids) || (!ids.length && /\b(bein|ben\b|benøkt|legs?\b|knebøy|squats?\b)/i.test(w.name)) ? 'bein' : t ? templateIcon(t) : 'overkropp'; };
/** Navn hos Garmin først, ellers det økten heter. Rekkefølgen teller. @type {[RegExp, string][]} */
const SPORTS = [[/tennis/, 'tennis'], [/squash|racquetball|badminton|pickle/, 'squash'], [/padd?el/, 'padel'], [/backcountry|topptur|randon/, 'topptur'], [/resort|snowboard|alpin|slalom/, 'alpint'], [/ski|langrenn/, 'ski'], [/gåtur/, 'ga'], [/hiking|fjell|tur\b/, 'tur'], [/walk|gange/, 'ga'], [/cycl|bik|syk[kl]|spinning/, 'sykkel'], [/swim|svøm/, 'svom']];
/** @param {string} s */
const sportIcon = (s) => SPORTS.find(([r]) => r.test(s.toLowerCase()))?.[1] ?? 'klokke';
/** @param {Workout} w */
export const workoutIcon = (w) => (w.type === 'lop' ? I.lop : w.type === 'annet' ? I[sportIcon(w.sport && w.sport !== 'other' ? w.sport : w.name)] : I[strengthIcon(w)]);
/** @param {Workout} w */
export const setCount = (w) => w.exercises.reduce((a, e) => a + working(e.sets).length, 0);
/** Det ene tallet som vises om økten: sett, km eller minutter. @param {Workout} w */
export const headline = (w) => (w.type === 'styrke' && w.exercises.length ? [String(setCount(w)), 'SETT'] : w.km ? [num(w.km), 'KM'] : [String(Math.max(1, Math.round(w.durationSec / 60))), 'MIN']);
/** @param {string} date @param {string} today */
export const when = (date, today) => { const n = daysBetween(date, today); return n === 0 ? 'I dag' : n < 7 ? DAYS[weekday(date)] : shortDate(date); };
/** @param {Workout} w @param {string} right */
export const row = (w, right) => { const [big, unit] = headline(w); return `<button class="row t-${w.type}" data-act="open:${w.id}">${fig(workoutIcon(w))}<span class="grow"><span class="row-name">${esc(titleOf(w))}</span><span class="row-big">${big}<small>${unit}</small></span></span><span class="row-when">${right}</span></button>`; };
/** Tid i pulssone 5 til 1. @param {number[]} z */
export function zoneBars(z) {
  const sum = z.reduce((a, b) => a + b, 0) || 1, hi = Math.max(...z, 1), t = (/** @type {number} */ s) => { const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)} t ${m % 60} m` : `${m} min`; };
  return [4, 3, 2, 1, 0].map((i) => `<div class="mus zone"><span>Sone ${i + 1}</span><span class="mus-b"><i style="width:${(z[i] / hi * 100).toFixed(1)}%"></i></span><b>${Math.round(z[i] / sum * 100)} %</b><span class="dim">${t(z[i])}</span></div>`).join('');
}
/** @param {string} field @param {string|undefined} v */
export const noteField = (field, v) => `<label class="name">Notat<textarea data-input="${field}" rows="2" maxlength="500">\n${esc(v)}</textarea></label>`;
/** Appens merke, på velkomst og hjemskjerm. */
export const logo = () => `<div class="i-app"><span>${line('M8 12h8M8 6.500v11M16 6.500v11M4.500 9v6M19.500 9v6', 52, 3.4)}</span></div>`;
/** Steg ved siden av hverandre. Toppen står stille, og bare innholdet glir. Det forrige steget ligger klart til venstre, så det følger med når man sveiper tilbake.
 * @param {{key:string, step:number, count:number, dir:number, back:string, close:string, first:boolean, cover?:boolean}} o first: om det første steget kan gå tilbake. cover: det første er en forside, som ikke telles @param {(i:number) => string} body */
export function stack(o, body) {
  const i = o.step, fwd = o.dir > 0, n = o.count - (o.cover ? 1 : 0), at = i + (o.cover ? 0 : 1), back = ` data-back="${o.back}"`;
  const one = (/** @type {number} */ k, /** @type {string} */ attrs) => `<div data-key="${o.key}-${k}"${attrs}>${body(k)}</div>`;
  return `<div class="full detail guide${!i && fwd ? ' page' : ''}" data-key="${o.key}"${!i && o.first ? back : ''} data-exit="${o.close}"><div class="bar44">${i || o.first ? round(o.back, 'Tilbake', D.left) : '<span></span>'}${at ? `<div class="dots" role="img" aria-label="Steg ${at} av ${n}">${Array.from({ length: n }, (_, k) => `<i class="${k < at ? 'on' : ''}"></i>`).join('')}</div>` : '<span></span>'}${round(o.close, 'Lukk', D.close)}</div>
  <div class="g-view">${i ? one(i - 1, ` class="g-step under${fwd ? ' go' : ''}" ${IOS || ANDROID ? 'aria-hidden="true"' : 'inert'}`) : ''}${one(i, ` class="g-step${i && fwd ? ' push' : ''}"${i ? back : ''}`)}</div></div>`;
}
export { esc, num, setsText };
