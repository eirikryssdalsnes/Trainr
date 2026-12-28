// Utvalg og snitt av helsedata. Alt her er dekket av tester. Mangler data, er svaret null.
import { addDays, addMonths, daysBetween, daysInMonth, parts, weekStart } from './dates.js';
/** @typedef {'sleep_s'|'deep_s'|'light_s'|'rem_s'|'awake_s'|'sleep_score'|'stress'|'resting_hr'|'hrv'|'vo2max'|'steps'} Key */
/** @typedef {{date:string} & Record<Key, number|null>} Day */

/** Siste dag med en verdi, ikke eldre enn maxAge dager. @param {Day[]} rows @param {Key} key @param {string} today @param {number} [maxAge] */
export function latest(rows, key, today, maxAge = Infinity) {
  for (let i = rows.length - 1; i >= 0; i--) { const v = rows[i][key]; if (v !== null && v !== undefined && rows[i].date <= today) return daysBetween(rows[i].date, today) <= maxAge ? { date: rows[i].date, v, row: rows[i] } : null; }
  return null;
}
/** Én verdi per dag de siste n dagene til og med end. @param {Day[]} rows @param {Key} key @param {string} end @param {number} n @returns {(number|null)[]} */
export function lastDays(rows, key, end, n) { const m = new Map(rows.map((r) => [r.date, r[key]])); return Array.from({ length: n }, (_, i) => m.get(addDays(end, i - n + 1)) ?? null); }
/** @param {(number|null)[]} list */
export function mean(list) { const v = list.filter((x) => x !== null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; }
/** Så mye søvn med klokka på må til for at hvilepuls og HRV skal være til å stole på. */
export const NIGHT = 5 * 3600;
/** @type {{of:Day[], rows:Day[]}|null} */ let clean = null;
/** Dagene uten usikre målinger. Er klokka ikke på om natten, oppgir den laveste puls på dagen som hvilepuls, og det er ofte 10–30 slag for høyt. @param {Day[]} rows @returns {Day[]} */
export function trusted(rows) {
  if (clean?.of !== rows) clean = { of: rows, rows: rows.map((r) => ((r.sleep_s ?? 0) >= NIGHT || (r.resting_hr === null && r.hrv === null) ? r : { ...r, resting_hr: null, hrv: null })) };
  return clean.rows;
}
const MARGIN = { resting_hr: () => 2, hrv: (/** @type {number} */ v) => v * 0.08 };
/** Snitt for de siste sju nettene, og om det er høyere eller lavere enn de fire ukene før. Pilen kommer bare når forskjellen er større enn det som er vanlig fra uke til uke. Trenger tre netter, og sju å sammenligne med.
 * @param {Day[]} rows @param {'resting_hr'|'hrv'} key @param {string} today */
export function nightTrend(rows, key, today) {
  const some = (/** @type {string} */ end, /** @type {number} */ n, /** @type {number} */ least) => { const l = lastDays(rows, key, end, n); return l.filter((x) => x !== null).length >= least ? mean(l) : null; };
  const v = some(today, 7, 3), p = some(addDays(today, -7), 28, 7);
  return v === null ? null : { v, dir: p === null || Math.abs(v - p) < MARGIN[key](p) ? 0 : Math.sign(v - p) };
}
/** Siste dag som er ferdig målt. @param {Key} key @param {string} today */
export const lastWhole = (key, today) => (key === 'steps' || key === 'stress' ? addDays(today, -1) : today);
/** Perioden delt opp til en graf: dag for dag i 28 dager, uke for uke i 13 uker, eller måned for måned i 12 måneder. v er snittet per dag.
 * Skritt og stress er ikke ferdig målt i dag, så dagen teller ikke i snitt. Skrittene så langt vises likevel for seg. @param {Day[]} rows @param {Key} key @param {string} today @param {number} days 28, 91 eller 365 @returns {{from:string, to:string, v:number|null}[]} */
export function spans(rows, key, today, days) {
  const m = new Map(rows.map((r) => [r.date, r[key] ?? null]));
  const last = lastWhole(key, today);
  if (days === 28) return Array.from({ length: 28 }, (_, i) => { const d = addDays(today, i - 27); return { from: d, to: d, v: d > last && key !== 'steps' ? null : m.get(d) ?? null }; });
  const of = (/** @type {string} */ from, /** @type {string} */ to) => { /** @type {(number|null)[]} */ const l = []; for (let d = from; d <= to && d <= last; d = addDays(d, 1)) l.push(m.get(d) ?? null); return { from, to, v: mean(l) }; };
  if (days === 91) return Array.from({ length: 13 }, (_, i) => { const d = addDays(weekStart(today), 7 * (i - 12)); return of(d, addDays(d, 6)); });
  return Array.from({ length: 12 }, (_, i) => { const ym = addMonths(today.slice(0, 7), i - 11), { y, m: mm } = parts(ym + '-01'); return of(ym + '-01', `${ym}-${daysInMonth(y, mm)}`); });
}
/** Garmins egne grenser. @param {number} v */
export const stressWord = (v) => (v <= 25 ? 'HVILE' : v <= 50 ? 'LAV' : v <= 75 ? 'MIDDELS' : 'HØY');
