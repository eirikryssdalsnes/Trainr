// Styrke i Statistikk, og resultatene øverst på siden for én øvelse. Viser bare det som er løftet, aldri beregnede tall.
import { S } from '../state.js';
import { WEEK, history, lastResults, muscleSets, progressOf, tone, working } from '../calc.js';
import { addDays, nearDate, shortDate } from '../dates.js';
import { MUSCLE } from '../data/muscles.js';
import { exercise, shortName, workOf } from '../data/program.js';
import { dot, figure } from './exercise.js';
import { GRID, chart, cursor, points, spark } from './graph.js';
import { D, esc, line, num, setsText, when } from './ui.js';
/** @typedef {import('../calc.js').DoneSet} DoneSet */

const FIRST = 8; // så mange øvelser vises før «Vis alle»
const reps = (/** @type {DoneSet[]} */ l) => l.map((s) => s.reps).join(', ');
const same = (/** @type {DoneSet[]} */ l) => l.every((s) => s.kg === l[0].kg);
/** Flisen til en øvelse: vekten sist, repsene og kurven for de siste åtte øktene. @param {{id:string, sets:DoneSet[], date:string}} r @param {number} W */
function tile(r, W) {
  const x = exercise(r.id), { heavy, marks } = progressOf(history(S.log, r.id), x.kind), m = marks[marks.length - 1], unit = heavy ? 'kg' : x.kind === 'time' ? 'sek' : 'reps', sub = heavy || m.sets.length > 1 ? `${reps(m.sets)} ${x.kind === 'time' ? 'sek' : 'reps'}` : '&nbsp;';
  return `<button class="tile" data-key="${r.id}" data-act="page:${r.id}:resultat"><span class="tile-t"><b>${esc(shortName(r.id))}</b>${line(D.right, 16)}</span><span class="tile-n">${heavy && x.kind ? '+' : ''}${num(m.v)}<small>${unit}</small></span><span class="tile-s">${sub}</span>${spark(marks.slice(-8).map((q) => q.v), W, heavy ? 10 : x.kind === 'time' ? 20 : 5)}</button>`;
}

export function strength() {
  const all = lastResults(S.log); if (!all.length) return '<div class="empty">Ingen styrkeøkter ennå</div>';
  // Sju dager, ikke kalenderuka, som er tom hver mandag.
  const week = S.log.filter((w) => w.type === 'styrke' && w.date > addDays(S.today, -7) && w.date <= S.today), list7 = week.flatMap((w) => w.exercises), n = list7.reduce((a, e) => a + working(e.sets).length, 0);
  const sum = muscleSets(list7, workOf), level = Object.fromEntries(Object.entries(sum).map(([m, k]) => [m, tone(k, WEEK)]));
  const m = S.muscleWeek, main = m ? all.filter((r) => workOf(r.id).main.includes(m)) : all, list = m ? [...main, ...all.filter((r) => workOf(r.id).help.includes(m))] : all, part = m || S.allLifts || all.length <= FIRST ? list : list.slice(0, FIRST);
  const says = Object.keys(sum).map((k) => `${MUSCLE[k]} ${['', 'aktivert', 'trent', 'godt trent'][level[k]]}`).join(', ');
  return `<div class="hs amt wk7"><div class="spread"><b>Siste 7 dager</b><span>${week.length ? `${week.length} ${week.length === 1 ? 'økt' : 'økter'}${n ? `, ${n} sett` : ''}` : 'Ingen økter'}</span></div>${figure(level, { act: 'muscle-week', on: m, all: true, says })}<div class="m-key">${['Aktivert', 'Trent', 'Godt trent'].map((l, i) => `<span>${dot(i + 1)}${l}</span>`).join('')}</div></div>
  ${m ? `<div class="pr-h amt" data-key="valgt">${dot(level[m] ?? 0)}<h2>${MUSCLE[m]}</h2><button class="txt" data-act="muscle-week:${m}">Vis alle</button></div>` : ''}
  ${part.length ? `<div class="tiles ex-tiles" data-key="fliser">${part.map((r, i) => tile(r, part.length % 2 && i === part.length - 1 ? 318 : 146)).join('')}</div>${part.length < list.length ? '<button class="wide" data-act="all-lifts">Vis alle</button>' : ''}` : '<div class="empty" data-key="ingen">Ingen øvelser ennå</div>'}`;
}
/** Rekorden man selv har lagt inn. Ellers står den ingen steder, og appen sier aldri noe om den. @param {string} id */
function record(id) {
  const r = S.settings[id]?.rec;
  return `<button class="card go rec-row" data-act="rec:${id}"><b class="grow">Rekord</b><span class="nw">${r ? `${setsText([r], exercise(id).kind)}<i>${shortDate(r.date)}${r.date.slice(0, 4) === S.today.slice(0, 4) ? '' : ` ${r.date.slice(0, 4)}`}</i>` : '<span class="add">Legg til</span>'}</span></button>`;
}

/** Teksten ved det første og det siste punktet. Den legges over eller under, der den ikke treffer linja eller en annen tekst, og utelates når det ikke er plass. @param {number[][]} xy @param {{i:number, t:string}[]} list viktigste først */
function labels(xy, list) {
  /** @type {number[][]} */ const used = [];
  return list.map(({ i, t }) => {
    const [x, y] = xy[i], w = t.length * 7 + 4, end = x > 326 - w / 2, x0 = end ? Math.min(326, x + 6) - w : x < w / 2 ? Math.max(0, x - 6) : x - w / 2;
    for (const base of [y - 11, y + 21]) {
      const box = [x0, base - 12, x0 + w, base + 4]; if (box[1] < -6 || box[3] > 150) continue;
      if (used.some((u) => u[0] < box[2] && box[0] < u[2] && u[1] < box[3] && box[1] < u[3])) continue;
      const hit = xy.some((p, k) => { const q = xy[k + 1] ?? p; for (let n = 0; n <= 20; n++) { const a = p[0] + (q[0] - p[0]) * n / 20, b = p[1] + (q[1] - p[1]) * n / 20; if (a > box[0] - 2 && a < box[2] + 2 && b > box[1] - 2 && b < box[3] + 2) return true; } return false; });
      if (hit) continue;
      used.push(box); return `<text class="pr-t${i === xy.length - 1 ? ' now' : ''}" x="${(end ? x0 + w : x0).toFixed(1)}" y="${base.toFixed(1)}"${end ? ' text-anchor="end"' : ''}>${t}</text>`;
    }
    return '';
  }).join('');
}

/** Siste økt, økten før og grafen. Grafen kommer når øvelsen er gjort tre ganger. @param {string} id */
export function result(id) {
  const H = history(S.log, id), { kind } = exercise(id), last = H[H.length - 1], before = H[H.length - 2]; if (!last) return '';
  const { heavy, marks } = progressOf(H, kind), plain = kind === 'time' ? 'sek' : 'reps';
  const one = (/** @type {string} */ label, /** @type {typeof last} */ h) => {
    const o = progressOf([h], kind), l = h.sets;
    // Med ulik vekt i settene står hvert sett for seg, så repsene ikke ser ut til å høre til arbeidsvekten.
    const under = !o.heavy ? (l.length > 1 ? `${reps(l)} ${plain}` : '') : same(l) ? `${reps(l)} reps` : l.map((s, i) => `<i class="nw">${num(s.kg)} × ${s.reps}${i < l.length - 1 ? ',' : ''}</i>`).join(' ');
    return `<div><span class="pr-l">${label}</span><b>${o.heavy && kind ? '+' : ''}${num(o.marks[0].v)}<small>${o.heavy ? 'kg' : plain}</small></b><span>${under}</span><span class="pr-d">${when(h.date, S.today)}</span></div>`;
  };
  const title = heavy ? 'Vekt' : kind === 'time' ? 'Sekunder i alt' : 'Reps i alt';
  const P = marks.filter((x) => x.date > addDays(S.today, -S.period)), c = P.length > 1 ? chart(P.map((x) => ({ date: x.date, v: x.v })), 150, 26, 122, heavy ? 10 : kind === 'time' ? 20 : 5) : null;
  const text = (/** @type {number} */ i) => `${heavy && kind ? '+' : ''}${num(P[i].v)} ${heavy ? 'kg' : plain}`, full = (/** @type {number} */ i) => (heavy ? `${text(i)} × ${reps(P[i].sets)}` : text(i)), marked = [...new Set([P.length - 1, 0])];
  return `<div class="pr-now${before ? '' : ' pr-one'}">${one('Sist', last)}${before ? one('Gangen før', before) : ''}</div>
  ${record(id)}
  ${marks.length > 2 ? `<div class="card pr-g"><div class="spread"><h2>${title}</h2><span class="delta"></span></div>
  ${c ? `<svg class="chart" width="100%" viewBox="0 0 326 150" ${points(c.xy, P.map((x, i) => `${full(i)}, ${shortDate(x.date)}`))} role="img" aria-label="${title}, fra ${text(0)} til ${text(P.length - 1)}">${GRID}<path d="${c.area}" fill="var(--ac)" fill-opacity="0.12"></path><path d="${c.s}" fill="none" stroke="var(--ac)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"></path>${P.length < 25 ? c.xy.slice(0, -1).map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" fill="var(--ac)"></circle>`).join('') : ''}<circle cx="${c.x}" cy="${c.y}" r="5.5" fill="var(--ac)"></circle>${labels(c.xy, marked.map((i) => ({ i, t: text(i) })))}${cursor('ac')}</svg>
  <div class="spread axis"><span>${nearDate(P[0].date, S.today)}</span><span>${nearDate(P[P.length - 1].date, S.today)}</span></div>` : `<div class="chart-empty">${P.length ? 'Bare én økt i perioden' : 'Ingen økter i perioden'}</div>`}
  <div class="periods">${[[91, '3 mnd'], [182, '6 mnd'], [365, '1 år']].map(([k, l]) => `<button class="${S.period === k ? 'on' : ''}" data-act="period:${k}" aria-pressed="${S.period === k}">${l}</button>`).join('')}</div></div>` : ''}`;
}
