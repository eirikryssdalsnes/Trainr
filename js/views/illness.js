// Sykdomsmåleren på Helse: kortet, siden som åpnes og arket der man sier hvor syk man er.
import { S } from '../state.js';
import { DAYS, addDays, daysBetween, nearDate, weekday } from '../dates.js';
import { trusted } from '../health.js';
import { NIGHTS, RISE, gauge, pulseKey, rise, spell, usual } from '../illness.js';
import { above, columns, poles } from './graph.js';
import { D, line, num, round, sheet } from './ui.js';

const rows = () => trusted(S.health?.rows ?? []);
const WORDS = ['null', 'én', 'to', 'tre', 'fire', 'fem', 'seks', 'sju', 'åtte', 'ni', 'ti', 'elleve', 'tolv', 'tretten', 'fjorten'];
const count = (/** @type {number} */ n) => WORDS[n] ?? String(n);
const read = () => { const key = pulseKey(S.health?.brand), g = gauge(rows(), key, S.today, S.sick); return g && { ...g, key }; };
/** @typedef {NonNullable<ReturnType<typeof read>>} Read */
/** 'i dag', 'i går', 'fredag' eller datoen @param {string} d */
const since = (d) => { const n = daysBetween(d, S.today); return n === 0 ? 'i dag' : n === 1 ? 'i går' : n < 7 ? DAYS[weekday(d)].toLowerCase() : nearDate(d, S.today); };
/** 'i natt' eller 'natt til fredag' @param {string} d */
const night = (d) => (d === S.today ? 'i natt' : `natt til ${since(d)}`);

/** Buen går fra syk til venstre til frisk til høyre. Viseren står nærmere midten når pulsen er litt høy. @param {Read} g */
function dial(g) {
  const R = 104, X = 130, Y = 124, at = (/** @type {number} */ a, /** @type {number} */ r) => `${(X - r * Math.cos(a * Math.PI / 180)).toFixed(1)} ${(Y - r * Math.sin(a * Math.PI / 180)).toFixed(1)}`;
  const on = { syk: 0, kan: 1, frisk: 2, faa: -1, gammel: -1 }[g.state], a = g.state === 'syk' ? 29 : g.state === 'kan' ? 90 : 158 - Math.max(0, Math.min(1, g.up / RISE)) * 28;
  const arc = [[0, 57], [61.5, 118.5], [123, 180]].map(([p, q], i) => `<path d="M${at(p, R)}A${R} ${R} 0 0 1 ${at(q, R)}" stroke="var(--${i === on ? 'ac' : 'btn'})"></path>`).join('');
  const s = Math.sin(a * Math.PI / 180) * 5, c = Math.cos(a * Math.PI / 180) * 5;
  return `<svg class="ill-d" viewBox="0 0 260 152" aria-hidden="true"><g fill="none" stroke-width="27">${arc}</g>${on < 0 ? '' : `<path d="M${(X + s).toFixed(1)} ${(Y - c).toFixed(1)}L${at(a, 80)}L${(X - s).toFixed(1)} ${(Y + c).toFixed(1)}Z" fill="var(--fg)" stroke="var(--fg)" stroke-width="3" stroke-linejoin="round"></path><circle cx="${X}" cy="${Y}" r="10" fill="var(--fg)"></circle>`}<text x="26" y="146" text-anchor="middle">Syk</text><text x="234" y="146" text-anchor="middle">Frisk</text></svg>`;
}
/** Ordet og linja under. @param {Read} g @returns {[string, string]} */
function says(g) {
  const left = NIGHTS - g.nights, p = spell(S.sick, S.today), when = g.date ? night(g.date) : '';
  if (g.state === 'syk') return ['Syk', `Siden ${since(p?.from ?? S.today)}`];
  if (g.state === 'faa') return [`${g.nights} av ${NIGHTS} netter`, `Sov med klokka ${count(left)} ${left === 1 ? 'natt' : 'netter'} til`];
  if (g.state === 'gammel') return ['Ikke målt', `Sist målt ${when}`];
  if (g.state === 'kan') return ['Kan bli syk', `Høyere puls enn vanlig ${count(g.row)} netter på rad`];
  return ['Frisk', g.up >= RISE ? `Høyere puls enn vanlig ${when}` : `Vanlig puls ${when}`];
}
/** @param {Read} g */
const face = (g) => { const [w, t] = says(g); return `${dial(g)}<span class="ill-w"><b${g.state === 'faa' || g.state === 'gammel' ? ' class="low"' : ''}>${w}</b><span class="sub">${t}</span></span>`; };
/** Spørsmålet eller rådet nederst. @param {Read} g */
function foot(g) {
  const p = spell(S.sick, S.today);
  if (g.state === 'syk') return `<div class="ill-q"><span>${p?.kind === 'lett' ? 'Tren rolig til du er frisk.' : 'Hvil til du er bedre.'}</span><button data-act="sick-well">Frisk igjen</button></div>`;
  return g.state === 'kan' && S.sick?.no !== S.today ? '<div class="ill-q"><span>Kjenner du deg syk?</span><button data-act="sick-no">Nei</button><button data-act="sick">Ja</button></div>' : '';
}
/** Kortet på Helse, under søvnen. Vises ikke uten puls fra søvnen. */
export function sickCard() {
  const g = read(); if (!g) return '';
  return `<div class="hs ill"><button class="ill-o" data-act="vital:syk"><span class="spread"><b>Sykdomsmåler</b>${line(D.right, 18)}</span>${face(g)}</button>${foot(g)}</div>`;
}
/** Natta mot det vanlige, én rad per måling. @param {Read} g */
function signs(g) {
  const R = rows(), d = g.date, r = R.find((x) => x.date === d); if (!d || !r || g.state === 'gammel') return '';
  const list = /** @type {[string, import('../illness.js').Sign, string][]} */ ([['Puls i søvn', g.key, 'BPM'], ['HRV', 'hrv', 'ms'], ['Pust', 'breath', '/min']]).flatMap(([name, k, unit]) => {
    const u = usual(R, k, d, S.sick), v = r[k]; if (!u || !v) return [];
    // Det lyse feltet i midten er 44 % av linja, så grensen for det vanlige ligger 22 % fra midten.
    const off = (v - u.mid) / u.tol, x = Math.max(5, Math.min(95, 50 + off * 22)), out = Math.abs(off) >= 1;
    return [`<div class="ill-r"><span>${name}</span><div class="ill-t" role="img" aria-label="${out ? (off > 0 ? 'Høyere enn vanlig' : 'Lavere enn vanlig') : 'Som vanlig'}"><u></u><i${out ? ' class="out"' : ''} style="left:${x.toFixed(0)}%"></i></div><b>${num(v, 0)}<small>${unit}</small></b></div>`];
  });
  const t = night(d); return list.length ? `<div class="card ill-c"><b>${t[0].toUpperCase()}${t.slice(1)}</b>${list.join('')}<div class="ill-k" aria-hidden="true"><span>Lavere</span><span>Vanlig</span><span>Høyere</span></div></div>` : '';
}
/** Slag over det vanlige de siste sju nettene. @param {Read} g */
function week(g) {
  const R = rows(), days = Array.from({ length: 7 }, (_, i) => addDays(S.today, i - 6)), v = days.map((d) => rise(R, g.key, d, S.sick)); if (v.filter((x) => x !== null).length < 2) return '';
  const up = v.map((x) => (x === null ? null : Math.max(0, Math.round(x)))), c = columns(up, 326, 24, 100, RISE * 2);
  return `<div class="card nt-g"><b>Slag over vanlig puls i søvn</b><svg class="chart" width="100%" viewBox="0 0 326 122" role="img" aria-label="${days.map((d, i) => `${DAYS[weekday(d)]} ${up[i] === null ? 'ikke målt' : up[i]}`).join(', ')}">${poles(up.map((x, i) => ({ d: c.all[i], v: x, now: (x ?? 0) >= RISE })), 'ac', 'var(--s3)')}${above(c.xy, up.map((x) => (x === null ? '' : String(x))))}${days.map((d, i) => `<text class="nt-x" x="${c.xy[i][0].toFixed(1)}" y="119" text-anchor="middle">${'SMTOTFL'[weekday(d)]}</text>`).join('')}</svg></div>`;
}
/** Siden som åpnes fra kortet. */
export function sickPage() {
  const g = read(); if (!g) return '';
  return `<div class="full detail hd page vt" data-key="vital-syk" data-back="close-vital">
  <div class="hero"><div class="bar84">${round('close-vital', 'Tilbake', D.left)}<span></span><span></span></div><div class="spread vt-t"><b>Sykdomsmåler</b></div><div class="ill-h">${face(g)}${foot(g)}</div></div>
  ${signs(g)}${week(g)}
  ${g.state === 'syk' || (g.state === 'kan' && S.sick?.no !== S.today) ? '' : '<button class="wide" data-act="sick">Jeg er syk</button>'}
  <p class="about">Er pulsen i søvn minst ${RISE} slag høyere enn vanlig to netter på rad, kan du være i ferd med å bli syk. Vanlig er regnet ut fra de siste seks ukene. HRV og pust flytter ikke viseren.</p>
  <p class="about">Alkohol, stress, lite søvn og harde økter gir også høyere puls. Derfor står det bare «Syk» når du har meldt fra selv.</p>
  <p class="about">Du kan være syk selv om det står «Frisk». Kontakt lege ved brystsmerter, hjertebank eller uvanlig tung pust.</p></div>`;
}
export const sickSheet = () => sheet('Hvor syk er du?', '', 'sick-close', '<button class="opt" data-act="sick-set:lett"><span><b>Litt forkjølet</b><span class="s14">Snue eller sår hals</span></span></button><button class="opt" data-act="sick-set:feber"><span><b>Ordentlig syk</b><span class="s14">Feber, hoste eller vondt i kroppen</span></span></button>', '');
