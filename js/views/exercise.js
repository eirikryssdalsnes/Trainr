// Muskelfiguren, siden for én øvelse, og skjemaet for egne øvelser.
import { S, isFavorite, lockedKind, validMake } from '../state.js';
import { SESSION, history, muscleSets, setsFrom, tone, toneSteps } from '../calc.js';
import { nearDate } from '../dates.js';
import { BACK, FRONT, OUTLINE } from '../data/body.js';
import { MUSCLE } from '../data/muscles.js';
import { exercise, workOf } from '../data/program.js';
import { FILMS } from '../data/film.js';
import { STEPS } from '../data/how.js';
import { result } from './strength.js';
import { D, STAR, esc, line, round, setsText, nameField } from './ui.js';

/** Når øvelse nummer i lyser opp. Siden får gli inn først, og alt er ferdig etter under tre sekunder, også i lange økter. @param {number} i @param {number} n */
const litAt = (i, n) => 520 + Math.round(i * Math.min(420, 1800 / n));
/** @param {Record<string, string>} part @param {Record<string, number>} level 0–3 per muskel @param {string} label @param {{act?:string, on?:string|null, all?:boolean, steps?:Record<string, number>[]|null}} o */
function side(part, level, label, { act, on, all, steps }) {
  const can = (/** @type {string} */ k) => !!act && !!MUSCLE[k] && (all || !!level[k]), keys = Object.keys(part);
  // Små muskler får en usynlig kant rundt seg, så de er lette å treffe.
  const hits = keys.filter(can).map((k) => `<path d="${part[k]}" class="m-hit" data-act="${act}:${k}"></path>`).join('');
  const half = keys.map((k) => `<path d="${part[k]}" class="m${steps ? 0 : level[k] ?? 0}${on === k ? ' m-on' : ''}"${can(k) ? ` data-act="${act}:${k}"` : ''}></path>`).join(''), both = (/** @type {string} */ g) => `<g>${g}</g><g transform="translate(200 0) scale(-1 1)">${g}</g>`;
  const svg = `<svg viewBox="14 0 172 440" role="img" aria-label="${label}">${both(`<path d="${OUTLINE}" class="m-out"></path>`)}${hits ? both(hits) : ''}${both(half)}</svg>`;
  // Rett etter økten: ett bilde per øvelse oppå den tomme kroppen, så bare gjennomsiktigheten beveger seg.
  return steps ? `<div class="mu-w">${svg}${steps.map((s, i) => `<svg class="mu-l" viewBox="14 0 172 440" aria-hidden="true" style="animation-delay:${litAt(i, steps.length)}ms">${both(keys.filter((k) => s[k]).map((k) => `<path d="${part[k]}" class="m${s[k]}"></path>`).join(''))}</svg>`).join('')}</div>` : svg;
}
/** Kroppen forfra og bakfra. @param {Record<string, number>} level @param {{act?:string, on?:string|null, all?:boolean, says?:string, steps?:Record<string, number>[]|null}} [o] all: også muskler uten farge kan trykkes på. says: leses opp for dem som ikke ser figuren */
export const figure = (level, o = {}) => `<div class="body"${o.says ? ` role="group" aria-label="${esc(o.says)}"` : ''}>${side(FRONT, level, 'Kroppen forfra', o)}${side(BACK, level, 'Kroppen bakfra', o)}</div>`;
/** «Bryst, fremre skulder». @param {string[]} l */
const names = (l) => l.map((m, i) => (i ? MUSCLE[m].toLowerCase() : MUSCLE[m])).join(', ');
export const dot = (/** @type {number} */ n) => `<i class="dot m${n}"></i>`;
/** @param {{main:string[], help:string[]}} w */
const roles = (w) => Object.fromEntries([...w.help.map((m) => [m, 2]), ...w.main.map((m) => [m, 3])]);

/** Ordene for de tre fargene. Grensene står i `tone` i calc.js, og vises aldri som tall. */
const WORDS = ['', 'Aktivert', 'Trent', 'Godt trent'];
/** Kortet med figuren. Et trykk på en muskel viser navnet og øvelsene som traff den, med settene som ble gjort. @param {string} title @param {import('../calc.js').Workout['exercises']} list @param {string} act @param {string|null} chosen @param {number[]} limits @param {boolean} [fresh] økten er nettopp fullført */
function card(title, list, act, chosen, limits, fresh) {
  const sum = muscleSets(list, workOf), level = Object.fromEntries(Object.entries(sum).map(([m, n]) => [m, tone(n, limits)])), on = chosen && sum[chosen] ? chosen : null;
  return `<div class="card trained amt">${title ? `<h2>${title}</h2>` : ''}${figure(level, { act, on, steps: fresh ? toneSteps(list, workOf, limits) : null, says: Object.keys(sum).map((m) => `${MUSCLE[m]} ${WORDS[level[m]].toLowerCase()}`).join(', ') })}
  ${on ? `<div data-key="${on}"><div class="m-head">${dot(level[on])}<b class="grow">${MUSCLE[on]}</b><button class="round" data-act="${act}:${on}" aria-label="Lukk ${MUSCLE[on].toLowerCase()}">${line(D.close, 16)}</button></div>${setsFrom(list, workOf, on).map((x) => `<div class="spread m-from"><span>${esc(exercise(x.id).name)}</span><span>${x.sets} sett</span></div>`).join('')}</div>` : `<div class="m-key" data-key="alle">${[1, 2, 3].map((t) => `<span>${dot(t)}${WORDS[t]}</span>`).join('')}</div>`}</div>`;
}
/** Musklene økten trente. @param {import('../calc.js').Workout} w */
export const trained = (w) => (w.exercises.some((e) => workOf(e.id).main.length) ? card('', w.exercises, 'muscle-on', S.muscleOn, SESSION, S.lit === w.id) : '');
const LOW = ['sete', 'innside', 'forside', 'bakside', 'legger'];
/** Et utsnitt av kroppen der økten traff mest: forfra eller bakfra, øverst eller nederst. Tom når musklene ikke er kjent. @param {import('../calc.js').Workout} w */
export function crop(w) {
  const sum = muscleSets(w.exercises, workOf), all = Object.entries(sum); if (!all.length) return '';
  const of = (/** @type {(k:string) => boolean} */ f) => all.reduce((a, [k, n]) => a + (f(k) ? n : 0), 0), level = Object.fromEntries(all.map(([m, n]) => [m, tone(n, SESSION)]));
  const back = of((k) => k in BACK && !(k in FRONT)) > of((k) => k in FRONT && !(k in BACK)), low = of((k) => LOW.includes(k)) > of((k) => !LOW.includes(k));
  return `<span class="crop amt${low ? ' low' : ''}" aria-hidden="true">${side(back ? BACK : FRONT, level, '', {})}</span>`;
}

/** Ordene som bytter mellom resultatene, filmen og musklene. @param {[string, string][]} list @param {string} on */
export const lookWords = (list, on) => `<div class="look-w">${list.map(([k, l]) => `<button class="${k === on ? 'on' : ''}" data-act="look:${k}" aria-pressed="${k === on}">${l}</button>`).join('')}</div>`;
/** Filmen og musklene ligger klare ved siden av hverandre, og glir når man trykker på ordene eller sveiper. Ingenting bygges på nytt da. Uten film vises bare musklene. @param {string} id @param {string} [body] */
export function look(id, body = figure(roles(workOf(id)))) {
  if (!FILMS[id]) return body;
  const film = S.look === 'film';
  return `<div class="look"><div class="look-t${film ? '' : ' on2'}" data-slide="${film ? 1 : 2}"><div${film ? '' : ' aria-hidden="true"'}><button class="film" data-act="film" aria-label="Spill filmen igjen"${film ? '' : ' tabindex="-1"'}><video data-key="film-${id}" data-film="${id}" poster="film/${id}.jpg?v=${FILMS[id]}" muted playsinline preload="none"></video></button></div><div${film ? ' aria-hidden="true"' : ''}>${body}</div></div></div>`;
}

/** Siden for én øvelse: resultatene, filmen, musklene, stegene, rådet og historikken. Fra Statistikk åpnes den med resultatene. */
export function page() {
  const id = S.page; if (!id) return '';
  const x = exercise(id), w = workOf(id), fav = isFavorite(id), H = history(S.log, id).reverse(), own = !!S.settings[id]?.make, steps = STEPS[id];
  /** @type {[string, string][]} */ const L = []; if (H.length) L.push(['resultat', 'Resultat']); if (FILMS[id]) L.push(['film', 'Bevegelse']); if (w.main.length) L.push(['muskler', 'Muskler']);
  const at = (L.find(([k]) => k === S.look) ?? L[L.length - 1])?.[0], res = at === 'resultat';
  const hist = H.length > (res ? 1 : 0) ? `<h2 class="h-hist">Historikk</h2><div class="card hist">${H.slice(0, S.allHistory ? undefined : 5).map((h) => `<div class="spread"><span class="sub2">${nearDate(h.date, S.today)}</span><span>${setsText(h.sets, x.kind)}</span></div>`).join('')}${H.length > 5 && !S.allHistory ? '<button class="txt" data-act="all-history">Vis alle</button>' : ''}</div>` : '';
  const does = steps ? `<div class="card how"><h2>Slik gjør du</h2><ol>${steps.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>${w.tip ? `<p>${esc(w.tip)}</p>` : ''}</div>` : w.tip ? `<p class="said tip">${esc(w.tip)}</p>` : '';
  const row = (/** @type {number} */ t, /** @type {string} */ label, /** @type {string[]} */ l) => (l.length ? `<div class="m-row2">${dot(t)}<span>${label}</span><b class="grow">${names(l)}</b></div>` : '');
  return `<div class="full detail page" data-key="ex-${id}" data-back="page-close"><div class="spread">${round('page-close', 'Tilbake', D.left)}<button class="round star2${fav ? ' on' : ''}" data-act="favorite:${id}" aria-pressed="${fav}" aria-label="Favoritt">${line(STAR, 24, 1.9)}</button></div>
  <h1 class="ex-h1"><button data-act="${own ? `make:${id}` : `rename:exercise:${id}`}" aria-label="${esc(x.name)}. Trykk for å endre navnet">${esc(x.name)}</button></h1>
  ${L.length > 1 ? lookWords(L, at ?? '') : ''}
  <div class="look-b${S.lookDir > 0 ? ' in-r' : S.lookDir < 0 ? ' in-l' : ''}" data-key="${res ? 'resultat' : 'om'}" data-steps="${L.length < 2 ? 0 : res ? 1 : at === L[1][0] && H.length ? 2 : 0}">${res ? result(id) : w.main.length ? `<div class="card trained" data-key="look">${look(id)}<div>${row(3, 'Primært', w.main)}${row(2, 'Sekundært', w.help)}</div></div>` : ''}
  ${res ? hist + does : does + hist}</div>
  <button class="wide" data-act="${own ? `make:${id}` : `rename:exercise:${id}`}">${own ? 'Rediger øvelsen' : 'Endre navn'}</button></div>`;
}

/** Lag eller rediger en egen øvelse. Musklene velges på figuren eller i lista. */
export function make() {
  const m = S.make; if (!m) return '';
  const lock = lockedKind(), seg = (/** @type {string} */ act, /** @type {string} */ l, /** @type {boolean} */ on, off = false) => `<button class="${on ? 'on' : ''}" data-act="${act}" aria-pressed="${on}"${off ? ' disabled' : ''}>${l}</button>`;
  return `<div class="full log rise" data-key="make"${m.dirty ? '' : ' data-exit="make-close"'}><div class="bar44">${round('make-close', 'Lukk', D.close, 's2')}<div class="mid t17">${m.id ? 'Rediger øvelse' : 'Ny øvelse'}</div><button class="round ac" data-act="make-save" aria-label="Lagre"${validMake() ? '' : ' disabled'}>${line(D.check, 22, 3)}</button></div>
  <div class="log-body"><div class="dr-h">${nameField('make-name', m.name, 40, 'Navn på øvelsen')}</div>
  <div class="name">Logges med<div class="seg three">${seg('make-kind:kg', 'Kg', m.kind === 'kg', lock && m.kind !== 'kg')}${seg('make-kind:body', 'Kroppsvekt', m.kind === 'body', lock && m.kind !== 'body')}${seg('make-kind:time', 'Tid', m.kind === 'time', lock && m.kind !== 'time')}</div></div>
  <div class="name">Muskler<div class="seg">${seg('make-role:main', `${dot(3)}Primært`, m.role === 'main')}${seg('make-role:help', `${dot(2)}Sekundært`, m.role === 'help')}</div></div>
  <div class="card trained">${figure(roles(m), { act: 'make-muscle', all: true })}</div>
  <div class="m-pick">${Object.entries(MUSCLE).map(([k, l]) => { const t = m.main.includes(k) ? 3 : m.help.includes(k) ? 2 : 0; return `<button class="chip${t ? ` on m${t}` : ''}" data-act="make-muscle:${k}" aria-pressed="${!!t}" aria-label="${l}${t === 3 ? ', primært' : t ? ', sekundært' : ''}">${l}</button>`; }).join('')}</div>
  ${m.id ? '<button class="danger" data-act="make-delete">Slett øvelsen</button>' : ''}</div></div>`;
}
