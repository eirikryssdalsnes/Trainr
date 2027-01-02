// Sykdomsmåleren: pulsen i søvn mot det vanlige for den enkelte. Rene funksjoner, dekket av tests/illness.test.js.
// Regelen bygger på Alavi m.fl. 2022 (doi 10.1038/s41591-021-01593-2): klart høyere puls enn medianen to netter på rad. Den skiller ikke sykdom fra alkohol, stress og harde økter, så appen sier bare «Kan bli syk».
import { addDays, daysBetween } from './dates.js';
import { NIGHT } from './health.js';
/** @typedef {import('./health.js').Day} Day */
/** @typedef {'sleep_hr'|'resting_hr'|'hrv'|'breath'} Sign */

/** Så mange netter må til, av de siste WINDOW dagene. */ export const NIGHTS = 14;
export const WINDOW = 42;
/** Så mange slag over det vanlige regnes som høyt. */ export const RISE = 4;

/** Polar og WHOOP oppgir puls målt i søvn som hvilepuls. Garmin har et eget tall for søvnen. @param {string|undefined} brand @returns {Sign} */
export const pulseKey = (brand) => (brand === 'polar' || brand === 'whoop' ? 'resting_hr' : 'sleep_hr');
/** @param {number[]} v */
const median = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
/** Det vanlige på en dato: medianen av nettene før, uten natta før, så en begynnende sykdom ikke flytter det. tol er hvor langt unna som regnes som vanlig.
 * @param {Day[]} rows @param {Sign} key @param {string} date @returns {{mid:number, tol:number}|null} */
export function usual(rows, key, date) {
  const from = addDays(date, 1 - WINDOW), v = rows.flatMap((r) => { const x = r[key]; return r.date >= from && r.date < addDays(date, -1) && (r.sleep_s ?? 0) >= NIGHT && x ? [x] : []; });
  if (v.length < NIGHTS - 2) return null;
  const mid = median(v);
  // HRV varierer mye fra person til person, så der følger grensen variasjonen. Pusten måles i hele tall, så ett pust til eller fra sier ingenting.
  return { mid, tol: key === 'hrv' ? Math.max(mid * 0.12, 1.5 * 1.4826 * median(v.map((x) => Math.abs(x - mid)))) : key === 'breath' ? 2 : RISE };
}
/** Slag over det vanlige en natt, eller null når natta ikke er målt. @param {Day[]} rows @param {Sign} key @param {string} date */
export function rise(rows, key, date) {
  const r = rows.find((x) => x.date === date), v = r && (r.sleep_s ?? 0) >= NIGHT ? r[key] : null, u = v ? usual(rows, key, date) : null;
  return v && u ? v - u.mid : null;
}
/** Hva måleren viser. date er natta den bygger på, og row er netter på rad med høy puls.
 * state: hvil (tre netter på rad, eller dobbelt så mye over grensen to netter på rad), rolig (to netter på rad), frisk, faa (for få netter) eller gammel (ikke målt i går eller i dag).
 * @param {Day[]} rows @param {Sign} key @param {string} today
 * @returns {{state:'hvil'|'rolig'|'frisk'|'faa'|'gammel', nights:number, date:string, up:number, row:number}|null} null når pulsen aldri er målt */
export function gauge(rows, key, today) {
  const ok = rows.filter((r) => r.date <= today && r[key] && (r.sleep_s ?? 0) >= NIGHT), date = ok[ok.length - 1]?.date; if (!date) return null;
  const nights = Math.min(NIGHTS, ok.filter((r) => r.date > addDays(today, -WINDOW)).length), now = rise(rows, key, date), up = now ?? 0;
  let row = 0; for (let d = date; row < 30 && (rise(rows, key, d) ?? 0) >= RISE; d = addDays(d, -1)) row++;
  const high = row > 1 && (row > 2 || up + (rise(rows, key, addDays(date, -1)) ?? 0) >= 4 * RISE);
  return { state: nights < NIGHTS ? 'faa' : daysBetween(date, today) > 1 || now === null ? 'gammel' : high ? 'hvil' : row > 1 ? 'rolig' : 'frisk', nights, date, up, row };
}
