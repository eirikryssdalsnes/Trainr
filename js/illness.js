// Sykdomsmåleren: pulsen i søvn mot det vanlige for den enkelte. Rene funksjoner, dekket av tests/illness.test.js.
// Regelen bygger på Alavi m.fl. 2022 (doi 10.1038/s41591-021-01593-2): klart høyere puls enn medianen to netter på rad. Den skiller ikke sykdom fra alkohol, stress og harde økter, så appen sier aldri «Syk» av seg selv.
import { addDays, daysBetween } from './dates.js';
import { NIGHT } from './health.js';
/** @typedef {import('./health.js').Day} Day */
/** En periode brukeren har meldt seg syk. to er null til man er frisk igjen. @typedef {{from:string, to:string|null, kind:'lett'|'feber'}} Spell */
/** no er dagen man sist svarte nei på om man kjenner seg syk. @typedef {{list:Spell[], no:string|null}} Sick */
/** @typedef {'sleep_hr'|'resting_hr'|'hrv'|'breath'} Sign */

/** Så mange netter må til, av de siste WINDOW dagene. */ export const NIGHTS = 14;
export const WINDOW = 42;
/** Så mange slag over det vanlige regnes som høyt. */ export const RISE = 4;

/** Polar og WHOOP oppgir puls målt i søvn som hvilepuls. Garmin har et eget tall for søvnen. @param {string|undefined} brand @returns {Sign} */
export const pulseKey = (brand) => (brand === 'polar' || brand === 'whoop' ? 'resting_hr' : 'sleep_hr');
/** @param {number[]} v */
const median = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
/** @param {Sick|null} sick @param {string} date */
const ill = (sick, date) => !!sick?.list.some((p) => p.from <= date && (!p.to || date < p.to));
/** Den siste perioden når den ikke er over. @param {Sick|null} sick @param {string} today */
export const spell = (sick, today) => sick?.list.find((p) => p.from <= today && !p.to) ?? null;

/** Det vanlige på en dato: medianen av nettene før, uten natta før og uten sykedager, så en begynnende sykdom ikke flytter det. tol er hvor langt unna som regnes som vanlig.
 * @param {Day[]} rows @param {Sign} key @param {string} date @param {Sick|null} sick @returns {{mid:number, tol:number}|null} */
export function usual(rows, key, date, sick) {
  const from = addDays(date, 1 - WINDOW), v = rows.flatMap((r) => { const x = r[key]; return r.date >= from && r.date < addDays(date, -1) && (r.sleep_s ?? 0) >= NIGHT && x && !ill(sick, r.date) ? [x] : []; });
  if (v.length < NIGHTS - 2) return null;
  const mid = median(v);
  // HRV varierer mye fra person til person, så der følger grensen variasjonen. Pusten måles i hele tall, så ett pust til eller fra sier ingenting.
  return { mid, tol: key === 'hrv' ? Math.max(mid * 0.12, 1.5 * 1.4826 * median(v.map((x) => Math.abs(x - mid)))) : key === 'breath' ? 2 : RISE };
}
/** Slag over det vanlige en natt, eller null når natta ikke er målt. @param {Day[]} rows @param {Sign} key @param {string} date @param {Sick|null} sick */
export function rise(rows, key, date, sick) {
  const r = rows.find((x) => x.date === date), v = r && (r.sleep_s ?? 0) >= NIGHT ? r[key] : null, u = v ? usual(rows, key, date, sick) : null;
  return v && u ? v - u.mid : null;
}
/** Hva måleren viser. date er natta den bygger på, og row er netter på rad med høy puls.
 * state: syk (meldt av brukeren), kan (to netter på rad), frisk, faa (for få netter) eller gammel (ikke målt i går eller i dag).
 * @param {Day[]} rows @param {Sign} key @param {string} today @param {Sick|null} sick
 * @returns {{state:'syk'|'kan'|'frisk'|'faa'|'gammel', nights:number, date:string|null, up:number, row:number}|null} null når pulsen aldri er målt */
export function gauge(rows, key, today, sick) {
  const ok = rows.filter((r) => r.date <= today && r[key] && (r.sleep_s ?? 0) >= NIGHT), last = ok[ok.length - 1]?.date ?? null, now = spell(sick, today);
  if (!last && !now) return null;
  const end = last ?? today, nights = Math.min(NIGHTS, ok.filter((r) => r.date > addDays(today, -WINDOW) && !ill(sick, r.date)).length), up = last ? rise(rows, key, end, sick) : null;
  let row = 0; for (let d = end; row < 30 && (rise(rows, key, d, sick) ?? 0) >= RISE; d = addDays(d, -1)) row++;
  const state = now ? 'syk' : nights < NIGHTS ? 'faa' : daysBetween(end, today) > 1 || up === null ? 'gammel' : row > 1 ? 'kan' : 'frisk';
  return { state, nights, date: last, up: up ?? 0, row };
}
