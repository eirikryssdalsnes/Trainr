// Styrke i Statistikk, og resultatene øverst på siden for én øvelse. Viser bare det som er løftet, aldri beregnede tall.
import { S } from '../state.js';
import { WEEK, history, lastResults, muscleSets, progressOf, tone } from '../calc.js';
import { addDays, longDate, shortDate } from '../dates.js';
import { I } from '../data/icons.js';
import { MUSCLE } from '../data/muscles.js';
import { exercise, workOf } from '../data/program.js';
import { dot, figure } from './exercise.js';
import { GRID, chart, cursor, points } from './graph.js';
import { esc, num, pic, setsText, when } from './ui.js';
/** @typedef {import('../calc.js').DoneSet} DoneSet */

const FIRST = 12; // så mange øvelser vises før «Vis alle»
const reps = (/** @type {DoneSet[]} */ l) => l.map((s) => s.reps).join(', ');
const same = (/** @type {DoneSet[]} */ l) => l.every((s) => s.kg === l[0].kg);
/** '60 kg × 8', '+10 kg × 6', '12 reps' eller '45 sek'. @param {DoneSet} s @param {string|undefined} kind @param {boolean} heavy */
const setText = (s, kind, heavy) => (heavy ? `${kind ? '+' : ''}${num(s.kg)} kg × ${s.reps}` : `${s.reps} ${kind === 'time' ? 'sek' : 'reps'}`);
/** Siste resultat til høyre i lista: vekten og repsene under. @param {DoneSet[]} l @param {string|undefined} kind */
function lastText(l, kind) {
  const k = l.map((s) => s.kg), lo = Math.min(...k), hi = Math.max(...k);
  if (kind === 'time' || (kind && !hi)) return [reps(l), kind === 'time' ? 'sek' : 'reps'];
  if (kind && !lo) return [setsText(l, 'body'), ''];
  return [`${kind ? '+' : ''}${lo === hi ? num(lo) : `${num(lo)}–${num(hi)}`} kg`, reps(l)];
}

export function strength() {
  const all = lastResults(S.log); if (!all.length) return '<div class="empty">Ingen styrkeøkter ennå</div>';
  // Sju dager, ikke kalenderuka, som er tom hver mandag.
  const sum = muscleSets(S.log.filter((w) => w.date > addDays(S.today, -7) && w.date <= S.today).flatMap((w) => w.exercises), workOf), level = Object.fromEntries(Object.entries(sum).map(([m, n]) => [m, tone(n, WEEK)]));
  const m = S.muscleWeek, main = m ? all.filter((r) => workOf(r.id).main.includes(m)) : all, list = m ? [...main, ...all.filter((r) => workOf(r.id).help.includes(m))] : all, part = m || S.allLifts || all.length <= FIRST + 1 ? list : list.slice(0, FIRST);
  const says = Object.keys(sum).map((k) => `${MUSCLE[k]} ${['', 'aktivert', 'trent', 'godt trent'][level[k]]}`).join(', ');
  return `<div class="card trained amt wk7"><h2>Siste 7 dager</h2>${figure(level, { act: 'muscle-week', on: m, all: true, says })}<div class="m-key">${['Aktivert', 'Trent', 'Godt trent'].map((l, i) => `<span>${dot(i + 1)}${l}</span>`).join('')}</div></div>
  ${m ? `<div class="pr-h amt" data-key="valgt">${dot(level[m] ?? 0)}<h2>${MUSCLE[m]}</h2><button class="txt" data-act="muscle-week:${m}">Vis alle</button></div>` : ''}
  ${part.length ? `<div class="card pr-list" data-key="liste">${part.map((r) => { const x = exercise(r.id), [a, b] = lastText(r.sets, x.kind); return `<button class="ex-line" data-key="${r.id}" data-act="page:${r.id}:resultat">${pic(I[r.id], 38)}<span class="grow"><b>${esc(x.name)}</b><span class="s14">${when(r.date, S.today)}</span></span><span class="pr-v"><b>${a}</b>${b ? `<span class="s14">${b}</span>` : ''}</span></button>`; }).join('')}${part.length < list.length ? '<button class="txt" data-act="all-lifts">Vis alle</button>' : ''}</div>` : '<div class="empty" data-key="ingen">Ingen øvelser ennå</div>'}`;
}

/** Teksten ved det første, det beste og det siste punktet. Den legges over eller under, der den ikke treffer linja eller en annen tekst, og utelates når det ikke er plass. @param {number[][]} xy @param {{i:number, t:string}[]} list viktigste først */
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

/** Siste økt, beste sett og grafen. Grafen kommer når øvelsen er gjort tre ganger. @param {string} id */
export function result(id) {
  const H = history(S.log, id), { kind } = exercise(id), last = H[H.length - 1]; if (!last) return '';
  const { heavy, best, marks } = progressOf(H, kind), top = progressOf([last], kind).marks[0]?.set ?? last.sets[0], unit = heavy ? 'kg' : kind === 'time' ? 'sek' : 'reps';
  const big = (/** @type {DoneSet} */ s) => `<b>${heavy ? (kind ? '+' : '') + num(s.kg) : s.reps}<small>${unit}</small></b>`;
  // Med ulik vekt i settene står hvert sett for seg, så repsene ikke ser ut til å høre til den tyngste.
  const under = !heavy ? (last.sets.length > 1 ? `${reps(last.sets)} ${unit}` : '') : same(last.sets) ? `${reps(last.sets)} reps` : last.sets.map((s, i) => `<i class="nw">${num(s.kg)} × ${s.reps}${i < last.sets.length - 1 ? ',' : ''}</i>`).join(' ');
  const two = H.length > 1 && best, title = heavy ? 'Tyngste sett' : kind === 'time' ? 'Lengste sett' : 'Flest reps i ett sett';
  const P = marks.filter((x) => x.date > addDays(S.today, -S.period)), v = (/** @type {DoneSet} */ s) => (heavy ? s.kg : s.reps), c = P.length > 1 ? chart(P.map((x) => ({ date: x.date, v: v(x.set) })), 150, 26, 122, heavy ? 10 : kind === 'time' ? 20 : 5) : null;
  const text = (/** @type {number} */ i) => setText(P[i].set, kind, heavy), hi = P.reduce((a, x, i) => (v(x.set) > v(P[a].set) || (v(x.set) === v(P[a].set) && x.set.reps > P[a].set.reps) ? i : a), 0), marked = [...new Set([P.length - 1, hi, 0])];
  return `<div class="pr-now${two ? '' : ' pr-one'}"><div><span class="pr-l">Sist</span>${big(top)}<span>${under}</span><span class="pr-d">${when(last.date, S.today)}</span></div>${two ? `<div><span class="pr-l">${heavy ? 'Beste sett' : title === 'Lengste sett' ? title : 'Flest reps'}</span>${big(best.set)}<span>${heavy ? `${best.set.reps} reps` : last.sets.length > 1 ? '&nbsp;' : ''}</span><span class="pr-d">${when(best.date, S.today)}</span></div>` : ''}</div>
  ${marks.length > 2 ? `<div class="card pr-g"><div class="spread"><h2>${title}</h2><span class="delta"></span></div>
  ${c ? `<svg class="chart" width="100%" viewBox="0 0 326 150" ${points(c.xy, P.map((x, i) => `${text(i)}, ${shortDate(x.date)}`))} role="img" aria-label="${title}, fra ${text(0)} til ${text(P.length - 1)}">${GRID}<path d="${c.area}" fill="var(--ac)" fill-opacity="0.12"></path><path d="${c.s}" fill="none" stroke="var(--ac)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"></path>${P.length < 25 ? c.xy.slice(0, -1).map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" fill="var(--ac)"></circle>`).join('') : ''}<circle cx="${c.x}" cy="${c.y}" r="5.5" fill="var(--ac)"></circle>${labels(c.xy, marked.map((i) => ({ i, t: text(i) })))}${cursor('ac')}</svg>
  <div class="spread axis"><span>${longDate(P[0].date, S.today)}</span><span>${longDate(P[P.length - 1].date, S.today)}</span></div>` : `<div class="chart-empty">${P.length ? 'Bare én økt i perioden' : 'Ingen økter i perioden'}</div>`}
  <div class="periods">${[[91, '3 mnd'], [182, '6 mnd'], [365, '1 år']].map(([k, l]) => `<button class="${S.period === k ? 'on' : ''}" data-act="period:${k}" aria-pressed="${S.period === k}">${l}</button>`).join('')}</div></div>` : ''}`;
}
