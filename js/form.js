// Løpeform: tempo ved samme puls, justert for bakker, varme og distanse. Rene funksjoner, dekket av tests/form.test.js.
import { addDays, daysBetween } from './dates.js';
/** @typedef {import('./calc.js').Workout} Workout */

export const WARM = 15; // grader. Under dette påvirker ikke varmen tempoet merkbart
export const MIN_RUNS = 6; // så mange turer må til før formen vises
/** Sekunder per km for hver høydemeter per km, for turer der klokka ikke har regnet ut bakkejustert tempo. */
const CLIMB = 0.7;

/** Tempo på flat vei, i sekunder per km. flat er usann når vi ikke vet noe om bakkene. @param {Workout} w */
export function flatPace(w) {
  const raw = w.durationSec / Number(w.km), g = w.gm ?? {};
  return g.gap ? { v: g.gap, flat: true } : g.elev !== undefined ? { v: raw - Math.min(raw * 0.15, CLIMB * g.elev / Number(w.km)), flat: true } : { v: raw, flat: false };
}
/** Turer som kan sammenlignes. Mølle, korte turer og turer uten puls holdes utenfor. @param {Workout} w */
export const comparable = (w) => { const p = w.km ? w.durationSec / w.km : 0; return w.type === 'lop' && !w.gm?.in && !!w.avgHr && w.avgHr > 100 && Number(w.km) >= 2 && w.durationSec >= 600 && p > 150 && p < 720; };
/** Tempo på flat vei uten tid man sto stille eller gikk, når klokka har målt det. @param {Workout} w */
const movingPace = (w) => { const part = (w.gm?.mv ?? 0) / w.durationSec; return flatPace(w).v * (part >= 0.5 && part < 1 ? part : 1); };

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

/** Ett punkt i formgrafen: tempoet på den tenkte turen, og usikkerheten. n er turene det bygger på. @typedef {{date:string, n:number, pace:number, se:number}} Point */
const YEARS = 1100; // dager
const FRESH = 90; // så mange dager etter siste tur vises formen
const SIGMA = 0.06; // hvor mye én tur vanligvis bommer. Læres av turene når det er nok av dem
/** Hvor fort formen endrer seg per dag (varians). Valgt slik at grafen ikke følger tilfeldigheter fra enkeltturer. */
const DRIFT = 5e-6;
/** @typedef {{m:number[], P:number[][]}} State formen, og hva puls, distanse og varme betyr, med usikkerhet */
/** @param {number[][]} A @param {number[][]} B */
const times = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((a, q, k) => a + q * B[k][j], 0)));
/** Formen ut fra alle turene. null når det er for få. Nye turer teller mer enn gamle, og turer som skiller seg mye ut, teller mindre. @param {Workout[]} log */
export function runForm(log) {
  // Bare de siste tre årene. Eldre turer sier lite om formen nå, og hva puls og varme betyr, endrer seg over tid.
  const every = log.filter(comparable), last = every.length ? addDays(every[every.length - 1].date, -YEARS) : '', runs = every.filter((w) => w.date > last); if (runs.length < MIN_RUNS) return null;
  const mid = (/** @type {number[]} */ l) => [...l].sort((a, b) => a - b)[l.length >> 1];
  const hr = Math.round(mid(runs.map((w) => Number(w.avgHr))) / 10) * 10, km = runs.reduce((a, w) => a + Number(w.km), 0) / runs.length >= 9 ? 10 : 8;
  /** @param {Workout} w */
  const x = (w) => [Number(w.avgHr) - hr, Math.log(Number(w.km) / km), Math.max(0, (w.gm?.temp ?? WARM) - WARM)];
  const rows = runs.map((w) => ({ date: w.date, f: [1, ...x(w)], y: Math.log(movingPace(w)) })), prior = [[mid(rows.map((r) => r.y)), 0.2], ...PRIOR], N = prior.length;
  let sigma = SIGMA, weight = rows.map(() => 1), /** @type {State[]} */ S = [];
  for (let turn = 0; turn < 4; turn++) {
    // Framover: hver tur flytter estimatet, og formen kan endre seg litt mellom turene.
    let m = prior.map((p) => p[0]), P = prior.map((p, i) => prior.map((_, j) => (i === j ? p[1] ** 2 : 0)));
    /** @type {State[]} */ const before = [];
    /** @type {State[]} */ const after = [];
    rows.forEach((r, i) => {
      if (i) { P = P.map((q) => [...q]); P[0][0] += DRIFT * daysBetween(rows[i - 1].date, r.date); }
      before.push({ m, P });
      const g = P.map((q) => q.reduce((a, c, j) => a + c * r.f[j], 0)), v = g.reduce((a, c, j) => a + c * r.f[j], 0) + sigma ** 2 / weight[i], e = r.y - m.reduce((a, c, j) => a + c * r.f[j], 0);
      m = m.map((c, j) => c + g[j] / v * e); P = P.map((q, j) => q.map((c, k) => c - g[j] * g[k] / v)); after.push({ m, P });
    });
    // Bakover: turene etterpå sier også noe om formen da.
    S = [...after];
    for (let i = rows.length - 2; i >= 0; i--) {
      const inv = invert(before[i + 1].P); if (!inv) return null;
      const A = after[i], B = before[i + 1], G = times(A.P, inv), d = S[i + 1].m.map((c, j) => c - B.m[j]), D = times(times(G, S[i + 1].P.map((q, j) => q.map((c, k) => c - B.P[j][k]))), G[0].map((_, j) => G.map((q) => q[j])));
      S[i] = { m: A.m.map((c, j) => c + G[j].reduce((a, q, k) => a + q * d[k], 0)), P: A.P.map((q, j) => q.map((c, k) => c + D[j][k])) };
    }
    const off = rows.map((r, i) => Math.abs(r.y - r.f.reduce((a, c, j) => a + c * S[i].m[j], 0)));
    sigma = Math.sqrt((10 * SIGMA ** 2 + off.reduce((a, e) => a + Math.min(e, 2.5 * sigma) ** 2, 0)) / (10 + Math.max(0, rows.length - N)));
    weight = off.map((e) => (e > 2 * sigma ? 2 * sigma / e : 1));
  }
  const b = S[S.length - 1].m.slice(1), first = rows[0].date;
  /** Logaritmen av tempoet, regnet om til den tenkte turen. @param {Workout} w */
  const even = (w) => Math.log(movingPace(w)) - x(w).reduce((a, q, i) => a + q * b[i], 0);
  const share = (/** @type {(w:Workout) => boolean} */ f) => runs.filter(f).length / runs.length;
  /** Formen på en dato, som logaritmen av tempoet. Mellom to turer brukes begge. @param {string} date */
  const level = (date) => {
    let i = rows.length - 1; while (i > 0 && rows[i].date > date) i--;
    const p = S[i], n = S[i + 1], gone = Math.max(0, daysBetween(rows[i].date, date)); if (!n) return { m: p.m[0], v: p.P[0][0] + DRIFT * gone };
    const all = daysBetween(rows[i].date, rows[i + 1].date), k = all ? gone / all : 0;
    return { m: p.m[0] * (1 - k) + n.m[0] * k, v: (Math.sqrt(p.P[0][0]) * (1 - k) + Math.sqrt(n.P[0][0]) * k) ** 2 + DRIFT * all * k * (1 - k) };
  };
  return {
    hr, km, sigma, heat: b[2], even,
    /** Om bakker og vær er kjent for nesten alle turene. */ flat: share((w) => flatPace(w).flat) > 0.8, weather: share((w) => typeof w.gm?.temp === 'number') > 0.8,
    /** Formen på en dato. null før det er seks turer, og når siste tur er mer enn tre måneder gammel. @param {string} date @returns {Point|null} */
    at(date) {
      const past = runs.filter((w) => w.date <= date), n = past.length; if (date < first || n < MIN_RUNS || daysBetween(past[n - 1].date, date) > FRESH) return null;
      const { m, v } = level(date), pace = Math.exp(m); return { date, n, pace, se: pace * Math.sqrt(v) };
    },
    /** Én tur mot det som er vanlig for perioden: sekunder bakker og varme kostet, og hvor langt den lå fra det ventede. @param {Workout} w */
    look(w) {
      const raw = w.durationSec / Number(w.km), flat = flatPace(w).v, warm = flat * (1 - Math.exp(-Math.max(0, b[2]) * x(w)[2]));
      return { hills: raw - flat, warm, even: flat - warm, off: runs.filter((r) => r.date <= w.date).length < MIN_RUNS || w.date < first ? null : (even(w) - level(w.date).m) / sigma };
    },
  };
}
