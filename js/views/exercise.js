// Muskelfiguren, siden for én øvelse, og skjemaet for egne øvelser.
import { S, isFavorite, lockedKind, validMake } from '../state.js';
import { history, muscleSets, setsFrom, tone } from '../calc.js';
import { longDate } from '../dates.js';
import { BACK, FRONT, OUTLINE } from '../data/body.js';
import { MUSCLE } from '../data/muscles.js';
import { exercise, workOf } from '../data/program.js';
import { D, STAR, esc, info, line, num, round, setsText } from './ui.js';

/** @param {Record<string, string>} part @param {Record<string, number>} level 0–3 per muskel @param {string} label @param {{act?:string, on?:string|null, all?:boolean}} o */
function side(part, level, label, { act, on, all }) {
  const can = (/** @type {string} */ k) => !!act && !!MUSCLE[k] && (all || !!level[k]), keys = Object.keys(part);
  // Små muskler får en usynlig kant rundt seg, så de er lette å treffe.
  const hits = keys.filter(can).map((k) => `<path d="${part[k]}" class="m-hit" data-act="${act}:${k}"></path>`).join('');
  const half = keys.map((k) => `<path d="${part[k]}" class="m${level[k] ?? 0}${on === k ? ' m-on' : ''}"${can(k) ? ` data-act="${act}:${k}"` : ''}></path>`).join(''), both = (/** @type {string} */ g) => `<g>${g}</g><g transform="translate(200 0) scale(-1 1)">${g}</g>`;
  return `<svg viewBox="14 0 172 440" role="img" aria-label="${label}">${both(`<path d="${OUTLINE}" class="m-out"></path>`)}${hits ? both(hits) : ''}${both(half)}</svg>`;
}
/** Kroppen forfra og bakfra. @param {Record<string, number>} level @param {{act?:string, on?:string|null, all?:boolean, says?:string}} [o] all: også muskler uten farge kan trykkes på. says: leses opp for dem som ikke ser figuren */
export const figure = (level, o = {}) => `<div class="body"${o.says ? ` role="group" aria-label="${esc(o.says)}"` : ''}>${side(FRONT, level, 'Kroppen forfra', o)}${side(BACK, level, 'Kroppen bakfra', o)}</div>`;
/** «Bryst, fremre skulder». @param {string[]} l */
const names = (l) => l.map((m, i) => (i ? MUSCLE[m].toLowerCase() : MUSCLE[m])).join(', ');
const dot = (/** @type {number} */ n) => `<i class="dot m${n}"></i>`;
/** @param {{main:string[], help:string[]}} w */
const roles = (w) => Object.fromEntries([...w.help.map((m) => [m, 2]), ...w.main.map((m) => [m, 3])]);

/** Musklene økten trente. Under figuren står bare hva fargene betyr. Et trykk på en muskel viser navnet og øvelsene som ga settene. @param {import('../calc.js').Workout} w */
export function trained(w) {
  const sum = muscleSets(w.exercises, workOf), level = Object.fromEntries(Object.entries(sum).map(([m, n]) => [m, tone(n)])), on = S.muscleOn && sum[S.muscleOn] ? S.muscleOn : null;
  if (!Object.keys(sum).length) return '';
  return `<div class="card trained"><div class="spread"><h2>Muskler trent</h2>${info('sett')}</div>${figure(level, { act: 'muscle-on', on, says: Object.keys(sum).map((m) => `${MUSCLE[m]} ${num(sum[m], 1)} sett`).join(', ') })}
  ${on ? `<div data-key="${on}"><div class="m-head">${dot(level[on])}<b class="grow">${MUSCLE[on]}</b><b class="m-sum">${num(sum[on], 1)} sett</b><button class="round" data-act="muscle-on:${on}" aria-label="Lukk ${MUSCLE[on].toLowerCase()}">${line(D.close, 16)}</button></div>${setsFrom(w.exercises, workOf, on).map((x) => `<div class="spread m-from"><span>${esc(exercise(x.id).name)}, ${x.sets} sett</span><span>${num(x.counts, 1)}</span></div>`).join('')}</div>` : `<div class="m-key" data-key="alle">${[[1, 'Under 2'], [2, '2–3,5'], [3, '4+ sett']].map(([t, l]) => `<span>${dot(+t)}${l}</span>`).join('')}</div>`}</div>`;
}

/** Siden for én øvelse: musklene, rådet og historikken. */
export function page() {
  const id = S.page; if (!id) return '';
  const x = exercise(id), w = workOf(id), fav = isFavorite(id), H = history(S.log, id).reverse(), own = !!S.settings[id]?.make;
  const row = (/** @type {number} */ t, /** @type {string} */ label, /** @type {string[]} */ l) => (l.length ? `<div class="m-row2">${dot(t)}<span>${label}</span><b class="grow">${names(l)}</b></div>` : '');
  return `<div class="full detail page" data-key="ex-${id}" data-back="page-close"><div class="spread">${round('page-close', 'Tilbake', D.left)}<button class="round star2${fav ? ' on' : ''}" data-act="favorite:${id}" aria-pressed="${fav}" aria-label="Favoritt">${line(STAR, 24, 1.9)}</button></div>
  <h1 class="ex-h1"><button data-act="${own ? `make:${id}` : `rename:exercise:${id}`}" aria-label="${esc(x.name)}. Trykk for å endre navnet">${esc(x.name)}</button></h1>
  ${w.main.length ? `<div class="card trained">${figure(roles(w))}<div class="m-roles"><div class="grow">${row(3, 'Primært', w.main)}${row(2, 'Sekundært', w.help)}</div>${info('sett')}</div></div>` : ''}
  ${w.tip ? `<p class="said tip">${esc(w.tip)}</p>` : ''}
  ${H.length ? `<h2 class="h-hist">Historikk</h2><div class="card hist">${H.slice(0, S.allHistory ? undefined : 5).map((h) => `<div class="spread"><span class="sub2">${longDate(h.date, S.today)}</span><span>${setsText(h.sets, x.kind)}</span></div>`).join('')}${H.length > 5 && !S.allHistory ? '<button class="txt" data-act="all-history">Vis alle</button>' : ''}</div>` : ''}
  <button class="wide" data-act="${own ? `make:${id}` : `rename:exercise:${id}`}">${own ? 'Rediger øvelsen' : 'Endre navn'}</button></div>`;
}

/** Lag eller rediger en egen øvelse. Musklene velges på figuren eller i lista. */
export function make() {
  const m = S.make; if (!m) return '';
  const lock = lockedKind(), seg = (/** @type {string} */ act, /** @type {string} */ l, /** @type {boolean} */ on, off = false) => `<button class="${on ? 'on' : ''}" data-act="${act}" aria-pressed="${on}"${off ? ' disabled' : ''}>${l}</button>`;
  return `<div class="full log rise" data-key="make"${m.dirty ? '' : ' data-exit="make-close"'}><div class="bar44">${round('make-close', 'Lukk', D.close, 's2')}<div class="mid t17">${m.id ? 'Rediger øvelse' : 'Ny øvelse'}</div><button class="round ac" data-act="make-save" aria-label="Lagre"${validMake() ? '' : ' disabled'}>${line(D.check, 22, 3)}</button></div>
  <div class="log-body"><label class="name">Navn<input data-input="make-name" maxlength="40" autocomplete="off" enterkeyhint="done" value="${esc(m.name)}"></label>
  <div class="name">Logges med<div class="seg three">${seg('make-kind:kg', 'Kg', m.kind === 'kg', lock && m.kind !== 'kg')}${seg('make-kind:body', 'Kroppsvekt', m.kind === 'body', lock && m.kind !== 'body')}${seg('make-kind:time', 'Tid', m.kind === 'time', lock && m.kind !== 'time')}</div></div>
  <div class="name">Muskler<div class="seg">${seg('make-role:main', `${dot(3)}Primært`, m.role === 'main')}${seg('make-role:help', `${dot(2)}Sekundært`, m.role === 'help')}</div></div>
  <div class="card trained">${figure(roles(m), { act: 'make-muscle', all: true })}</div>
  <div class="m-pick">${Object.entries(MUSCLE).map(([k, l]) => { const t = m.main.includes(k) ? 3 : m.help.includes(k) ? 2 : 0; return `<button class="chip${t ? ` on m${t}` : ''}" data-act="make-muscle:${k}" aria-pressed="${!!t}" aria-label="${l}${t === 3 ? ', primært' : t ? ', sekundært' : ''}">${l}</button>`; }).join('')}</div>
  ${m.id ? '<button class="danger" data-act="make-delete">Slett øvelsen</button>' : ''}</div></div>`;
}
