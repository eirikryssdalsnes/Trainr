// Utvalg og snitt av helsedata. Alt her er dekket av tester. Mangler data, er svaret null.
import { addDays, addMonths, daysBetween, daysInMonth, parts, weekStart } from './dates.js';
/** @typedef {'sleep_s'|'deep_s'|'light_s'|'rem_s'|'awake_s'|'sleep_score'|'stress'|'resting_hr'|'hrv'|'body_battery'|'vo2max'|'steps'} Key */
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
/** Snitt siste 7 dager, og retning mot de 7 før. @param {Day[]} rows @param {Key} key @param {string} today */
export function weekTrend(rows, key, today) {
  const v = mean(lastDays(rows, key, today, 7)), p = mean(lastDays(rows, key, addDays(today, -7), 7));
  return v === null ? null : { v, dir: p === null ? 0 : Math.sign(Math.round(v) - Math.round(p)) };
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
