// Utvalg og snitt av helsedata. Alt her er dekket av tester. Mangler data, er svaret null.
import { addDays, daysBetween } from './dates.js';
/** @typedef {'sleep_s'|'deep_s'|'light_s'|'rem_s'|'awake_s'|'sleep_score'|'stress'|'resting_hr'|'hrv'|'body_battery'|'vo2max'} Key */
/** @typedef {{date:string} & Record<Key, number|null>} Day */

/** Siste dag med en verdi, ikke eldre enn maxAge dager. @param {Day[]} rows @param {Key} key @param {string} today @param {number} [maxAge] */
export function latest(rows, key, today, maxAge = Infinity) {
  for (let i = rows.length - 1; i >= 0; i--) { const v = rows[i][key]; if (v !== null && rows[i].date <= today) return daysBetween(rows[i].date, today) <= maxAge ? { date: rows[i].date, v, row: rows[i] } : null; }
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
/** Garmins egne grenser. @param {number} v */
export const stressWord = (v) => (v <= 25 ? 'HVILE' : v <= 50 ? 'LAV' : v <= 75 ? 'MIDDELS' : 'HØY');
