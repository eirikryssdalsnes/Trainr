// Sykdomsmåleren på Helse: kortet og siden som åpnes.
import { S } from '../state.js';
import { DAYS, addDays, daysBetween, nearDate, weekday } from '../dates.js';
import { trusted } from '../health.js';
import { HIGH, NIGHTS, gauge, off, score, usual } from '../illness.js';
import { columns, poles } from './graph.js';
import { D, line, num, round } from './ui.js';

const rows = () => trusted(S.health?.rows ?? []);
const WORDS = ['null', 'én', 'to', 'tre', 'fire', 'fem', 'seks', 'sju', 'åtte', 'ni', 'ti', 'elleve', 'tolv', 'tretten', 'fjorten'];
const count = (/** @type {number} */ n) => WORDS[n] ?? String(n);
const read = () => gauge(rows(), S.today);
/** @typedef {NonNullable<ReturnType<typeof read>>} Read */
/** 'i dag', 'i går', 'fredag' eller datoen @param {string} d */
const since = (d) => { const n = daysBetween(d, S.today); return n === 0 ? 'i dag' : n === 1 ? 'i går' : n < 7 ? DAYS[weekday(d)].toLowerCase() : nearDate(d, S.today); };
/** 'i natt' eller 'natt til fredag' @param {string} d */
const night = (d) => (d === S.today ? 'i natt' : `natt til ${since(d)}`);

/** Buen går fra frisk til venstre til syk til høyre. Viseren står nærmere midten jo mer natta skiller seg fra det vanlige. @param {Read} g */
function dial(g) {
  const R = 104, X = 130, Y = 124, at = (/** @type {number} */ a, /** @type {number} */ r) => `${(X - r * Math.cos(a * Math.PI / 180)).toFixed(1)} ${(Y - r * Math.sin(a * Math.PI / 180)).toFixed(1)}`;
  const on = { frisk: 0, kan: 1, syk: 2, faa: -1, gammel: -1 }[g.state], a = g.state === 'syk' ? 151 : g.state === 'kan' ? 90 : 22 + Math.max(0, Math.min(1, g.now / HIGH)) * 28;
  const arc = [[0, 57], [61.5, 118.5], [123, 180]].map(([p, q], i) => `<path d="M${at(p, R)}A${R} ${R} 0 0 1 ${at(q, R)}" stroke="var(--${i === on ? 'ac' : 'btn'})"></path>`).join('');
  const s = Math.sin(a * Math.PI / 180) * 5, c = Math.cos(a * Math.PI / 180) * 5;
  return `<svg class="ill-d" viewBox="0 0 260 152" aria-hidden="true"><g fill="none" stroke-width="27">${arc}</g>${on < 0 ? '' : `<path d="M${(X + s).toFixed(1)} ${(Y - c).toFixed(1)}L${at(a, 80)}L${(X - s).toFixed(1)} ${(Y + c).toFixed(1)}Z" fill="var(--fg)" stroke="var(--fg)" stroke-width="3" stroke-linejoin="round"></path><circle cx="${X}" cy="${Y}" r="10" fill="var(--fg)"></circle>`}<text x="26" y="146" text-anchor="middle">Frisk</text><text x="234" y="146" text-anchor="middle">Syk</text></svg>`;
}
/** Ordet og linja under. @param {Read} g @returns {[string, string]} */
function says(g) {
  const left = NIGHTS - g.nights, when = night(g.date);
  if (g.state === 'faa') return [`${g.nights} av ${NIGHTS} netter`, `Sov med klokka ${count(left)} ${left === 1 ? 'natt' : 'netter'} til`];
  if (g.state === 'gammel') return ['Ikke målt', `Sist målt ${when}`];
  if (g.state === 'syk') return ['Trolig syk', 'Hvil i dag'];
  if (g.state === 'kan') return ['Kan bli syk', 'Ta det rolig i dag'];
  return ['Frisk', g.now >= HIGH ? `Uvanlige målinger ${when}` : `Som vanlig ${when}`];
}
/** @param {Read} g */
const face = (g) => { const [w, t] = says(g); return `${dial(g)}<span class="ill-w"><b${g.state === 'faa' || g.state === 'gammel' ? ' class="low"' : ''}>${w}</b><span class="sub">${t}</span></span>`; };
/** Kortet på Helse, under søvnen. Vises ikke uten puls fra søvnen. */
export function sickCard() {
  const g = read(); return g ? `<button class="hs ill" data-act="vital:syk"><span class="spread"><b>Sykdomsmåler</b>${line(D.right, 18)}</span>${face(g)}</button>` : '';
}
/** Natta mot det vanlige, én rad per måling. Hvilepulsen fra Polar er målt i søvn, så den heter det her. @param {Read} g */
function signs(g) {
  const R = rows(), d = g.date, r = R.find((x) => x.date === d); if (!r || g.state === 'gammel') return '';
  const list = /** @type {[string, import('../illness.js').Sign, string][]} */ ([['Puls i søvn', 'sleep_hr', 'BPM'], [S.health?.brand === 'polar' ? 'Puls i søvn' : 'Hvilepuls', 'resting_hr', 'BPM'], ['HRV', 'hrv', 'ms'], ['Pust', 'breath', '/min']]).flatMap(([name, k, unit]) => {
    const u = usual(R, k, d), v = r[k]; if (!u || !v) return [];
    // Det lyse feltet i midten er 44 % av linja, så grensen for det vanlige ligger 22 % fra midten.
    const far = (v - u.mid) / u.tol, x = Math.max(5, Math.min(95, 50 + far * 22)), out = (off(R, k, r) ?? 0) >= 1;
    return [`<div class="ill-r"><span>${name}</span><div class="ill-t" role="img" aria-label="${out ? (far > 0 ? 'Høyere enn vanlig' : 'Lavere enn vanlig') : 'Som vanlig'}"><u></u><i${out ? ' class="out"' : ''} style="left:${x.toFixed(0)}%"></i></div><b>${num(v, 0)}<small>${unit}</small></b></div>`];
  });
  const t = night(d); return list.length ? `<div class="card ill-c"><b>${t[0].toUpperCase()}${t.slice(1)}</b>${list.join('')}<div class="ill-k" aria-hidden="true"><span>Lavere</span><span>Vanlig</span><span>Høyere</span></div></div>` : '';
}
/** De siste sju nettene: høyere søyle jo mer natta skilte seg fra det vanlige, og lys når den teller. Netter uten måling er tomme. */
function week() {
  const R = rows(), days = Array.from({ length: 7 }, (_, i) => addDays(S.today, i - 6)), v = days.map((d) => score(R, d)); if (v.filter((x) => x !== null).length < 2) return '';
  const up = v.map((x) => (x === null ? null : Math.max(0.01, x))), c = columns(up, 326, 6, 74, 2), high = (/** @type {number|null} */ x) => (x ?? 0) >= HIGH;
  return `<div class="card nt-g"><b>Avvik siste sju netter</b><svg class="chart" width="100%" viewBox="0 0 326 96" role="img" aria-label="${days.map((d, i) => `${DAYS[weekday(d)]} ${v[i] === null ? 'ikke målt' : high(v[i]) ? 'uvanlig' : 'som vanlig'}`).join(', ')}">${poles(up.flatMap((x, i) => (x === null ? [] : [{ d: c.all[i], v: x, now: high(x) }])), 'ac', 'var(--s3)')}${days.map((d, i) => `<text class="nt-x" x="${c.xy[i][0].toFixed(1)}" y="93" text-anchor="middle">${'SMTOTFL'[weekday(d)]}</text>`).join('')}</svg></div>`;
}
/** Siden som åpnes fra kortet. */
export function sickPage() {
  const g = read(); if (!g) return '';
  return `<div class="full detail hd page vt" data-key="vital-syk" data-back="close-vital">
  <div class="hero"><div class="bar84">${round('close-vital', 'Tilbake', D.left)}<span></span><span></span></div><div class="spread vt-t"><b>Sykdomsmåler</b></div><div class="ill-h">${face(g)}</div></div>
  ${signs(g)}${week()}
  <p class="about">Måleren legger sammen puls, HRV og pust mens du sover. Skiller de seg fra det vanlige to netter på rad, kan du være i ferd med å bli syk. Alkohol, stress, lite søvn og harde økter kan gi det samme.</p></div>`;
}
