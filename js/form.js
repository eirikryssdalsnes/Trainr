// Løpeform: tempo ved samme puls, justert for bakker, varme og distanse. Rene funksjoner, dekket av tests/form.test.js.
import { parts } from './dates.js';
/** @typedef {import('./calc.js').Workout} Workout */

export const WARM = 15; // grader. Under dette påvirker ikke varmen tempoet merkbart
/** Så mange ganger usikkerheten må en forskjell være. Prøvd mot 300 tilfeldige sett med turer, der fasiten lå innenfor i 95 % av dem. */
export const SURE = 2.15;
export const MIN_RUNS = 6; // så mange turer må en periode ha for å vises
/** Sekunder per km for hver høydemeter per km, for turer der klokka ikke har regnet ut bakkejustert tempo. */
const CLIMB = 0.7;

/** Tempo på flat vei, i sekunder per km. flat er usann når vi ikke vet noe om bakkene. @param {Workout} w */
export function flatPace(w) {
  const raw = w.durationSec / Number(w.km), g = w.gm ?? {};
  return g.gap ? { v: g.gap, flat: true } : g.elev !== undefined ? { v: raw - Math.min(raw * 0.15, CLIMB * g.elev / Number(w.km)), flat: true } : { v: raw, flat: false };
}
/** Turer som kan sammenlignes. Mølle, korte turer og turer uten puls holdes utenfor. @param {Workout} w */
export const comparable = (w) => { const p = w.km ? w.durationSec / w.km : 0; return w.type === 'lop' && !w.gm?.in && !!w.avgHr && w.avgHr > 100 && Number(w.km) >= 2 && w.durationSec >= 600 && p > 150 && p < 720; };
/** Kvartalet, som '2026-2'. @param {string} date */
const quarter = (date) => { const { y, m } = parts(date); return `${y}-${Math.ceil(m / 3)}`; };

/** Den inverse matrisen, eller null. @param {number[][]} A */
function invert(A) {
  const n = A.length, M = A.map((r, i) => [...r, ...r.map((_, j) => (i === j ? 1 : 0))]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-12) return null;
    [M[c], M[p]] = [M[p], M[c]];
    const d = M[c][c]; for (let j = 0; j < 2 * n; j++) M[c][j] /= d;
    for (let r = 0; r < n; r++) if (r !== c && M[r][c]) { const f = M[r][c]; for (let j = 0; j < 2 * n; j++) M[r][j] -= f * M[c][j]; }
  }
  return M.map((r) => r.slice(n));
}
/**
 * Hvor mye puls, distanse og varme betyr, som andel av tempoet. Utgangspunktet er [verdi, usikkerhet], og turene flytter det.
 * Har noen få turer, blir justeringen derfor forsiktig. Varme starter på null, så den må vises i egne turer før den brukes.
 */
const PRIOR = /** @type {[number, number][]} */ ([[-0.007, 0.003], [0.03, 0.03], [0, 0.01]]);

/** @typedef {{key:string, n:number, pace:number, se:number}} Period */
/** Formen per kvartal. null når det er for få turer. @param {Workout[]} log */
export function runForm(log) {
  const runs = log.filter(comparable); if (runs.length < MIN_RUNS) return null;
  const mid = (/** @type {number[]} */ l) => [...l].sort((a, b) => a - b)[l.length >> 1];
  const hr = Math.round(mid(runs.map((w) => Number(w.avgHr))) / 5) * 5, km = Math.max(2, Math.round(mid(runs.map((w) => Number(w.km)))));
  const keys = [...new Set(runs.map((w) => quarter(w.date)))].sort(), K = keys.length, N = K + PRIOR.length;
  /** @param {Workout} w */
  const x = (w) => [Number(w.avgHr) - hr, Math.log(Number(w.km) / km), Math.max(0, (w.gm?.temp ?? WARM) - WARM)];
  const rows = runs.map((w) => ({ k: keys.indexOf(quarter(w.date)), x: x(w), y: Math.log(flatPace(w).v) }));
  let sigma = 0.08, /** @type {number[][]} */ cov = [], /** @type {number[]} */ b = [];
  for (let turn = 0; turn < 4; turn++) {
    const A = Array.from({ length: N }, () => new Array(N).fill(0)), v = new Array(N).fill(0);
    PRIOR.forEach(([m, s], i) => { A[K + i][K + i] += 1 / s ** 2; v[K + i] += m / s ** 2; });
    for (let i = 0; i < K; i++) A[i][i] += 1e-6;
    for (const r of rows) {
      const f = [...keys.map((_, i) => (i === r.k ? 1 : 0)), ...r.x];
      // Turer som skiller seg mye ut, teller mindre.
      const e = b.length ? Math.abs(r.y - f.reduce((a, q, i) => a + q * b[i], 0)) / sigma : 0, w = (e > 2.5 ? 2.5 / e : 1) / sigma ** 2;
      for (let i = 0; i < N; i++) if (f[i]) { v[i] += w * f[i] * r.y; for (let j = 0; j < N; j++) A[i][j] += w * f[i] * f[j]; }
    }
    const inv = invert(A); if (!inv) return null;
    cov = inv; b = inv.map((r) => r.reduce((a, q, j) => a + q * v[j], 0));
    const sum = rows.reduce((a, r) => { const e = r.y - b[r.k] - r.x.reduce((c, q, i) => c + q * b[K + i], 0); return a + Math.min(e * e, 6.25 * sigma * sigma); }, 0);
    sigma = Math.min(0.2, Math.max(0.03, Math.sqrt(sum / Math.max(4, rows.length - K - 2))));
  }
  const periods = keys.map((key, i) => ({ key, i, n: rows.filter((r) => r.k === i).length, pace: Math.exp(b[i]), se: Math.exp(b[i]) * Math.sqrt(cov[i][i]) })).filter((p) => p.n >= MIN_RUNS);
  const share = (/** @type {(w:Workout) => boolean} */ f) => runs.filter(f).length / runs.length;
  return {
    hr, km, sigma, periods, heat: b[K + 2],
    /** Om bakker og vær er kjent for nesten alle turene. */ flat: share((w) => flatPace(w).flat) > 0.8, weather: share((w) => typeof w.gm?.temp === 'number') > 0.8,
    /** Sekunder per km fra a til b, der minus er raskere. sure er sann når forskjellen er større enn usikkerheten. @param {typeof periods[number]} from @param {typeof periods[number]} to */
    change(from, to) { const d = to.pace - from.pace, se = to.pace * Math.sqrt(Math.max(0, cov[from.i][from.i] + cov[to.i][to.i] - 2 * cov[from.i][to.i])); return { d, se, sure: Math.abs(d) > SURE * se }; },
    /** Én tur mot det som er vanlig for perioden: sekunder bakker og varme kostet, og hvor langt den lå fra det ventede. @param {Workout} w */
    look(w) {
      const at = keys.indexOf(quarter(w.date)), raw = w.durationSec / Number(w.km), flat = flatPace(w).v, f = x(w), warm = flat * (1 - Math.exp(-Math.max(0, b[K + 2]) * f[2]));
      const near = rows.filter((r) => r.k === at).length;
      return { hills: raw - flat, warm, even: flat - warm, off: at < 0 || near < MIN_RUNS ? null : (Math.log(flat) - b[at] - f.reduce((a, q, i) => a + q * b[K + i], 0)) / sigma };
    },
  };
}
