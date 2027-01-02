// Sykdomsmåleren: puls i søvn, hvilepuls, HRV og pust mot det vanlige for den enkelte, lagt sammen til ett tall per natt. Rene funksjoner, dekket av tests/illness.test.js.
// To netter på rad og avstanden i puls bygger på Alavi m.fl. 2022 (doi 10.1038/s41591-021-01593-2). Vektene og grensene for det samlede tallet er vår egen vurdering, prøvd på Eiriks netter. Alkohol, stress og harde økter kan gi samme utslag som sykdom, så appen sier aldri at noen er syk, bare «Trolig syk».
import { addDays, daysBetween } from './dates.js';
import { NIGHT } from './health.js';
/** @typedef {import('./health.js').Day} Day */
/** @typedef {'sleep_hr'|'resting_hr'|'hrv'|'breath'} Sign */

/** Så mange netter må til, av de siste WINDOW dagene. */ export const NIGHTS = 14;
export const WINDOW = 42;
/** Så mange slag over det vanlige regnes som høyt. */ const RISE = 4;
/** En natt teller når tallet er minst HIGH. Er snittet av to slike netter minst SICK, er utslaget kraftig. */ export const HIGH = 0.5;
export const SICK = 1;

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
/** Hvor langt en måling er fra det vanlige, i den retningen sykdom trekker. 1 er grensen for det vanlige. @param {Day[]} rows @param {Sign} key @param {Day} r */
export function off(rows, key, r) {
  const v = (r.sleep_s ?? 0) >= NIGHT ? r[key] : null, u = v ? usual(rows, key, r.date) : null;
  return v && u ? (key === 'hrv' ? u.mid - v : v - u.mid) / u.tol : null;
}
/** Natta samlet: puls teller halvparten, og HRV og pust en firedel hver. Puls i søvn og hvilepuls følger hverandre, så de teller som én. Mangler HRV eller pust, teller resten mer. null uten puls. @param {Day[]} rows @param {string} date */
export function score(rows, date) {
  const r = rows.find((x) => x.date === date); if (!r) return null;
  // Én måling alene får ikke trekke mer enn dobbelt så mye som grensen.
  const of = (/** @type {Sign} */ k) => { const x = off(rows, k, r); return x === null ? null : Math.max(-1, Math.min(2, x)); };
  const p = [of('sleep_hr'), of('resting_hr')].filter((x) => x !== null); if (!p.length) return null;
  const l = [[p.reduce((a, b) => a + b, 0) / p.length, 2], ...[of('hrv'), of('breath')].flatMap((x) => (x === null ? [] : [[x, 1]]))];
  return l.reduce((a, [x, w]) => a + x * w, 0) / l.reduce((a, [, w]) => a + w, 0);
}
/** Hva måleren viser. date er natta den bygger på, og now er tallet for den.
 * state: frisk, kan (to netter på rad), syk (to netter på rad med kraftig utslag), faa (for få netter) eller gammel (ikke målt i går eller i dag).
 * @param {Day[]} rows @param {string} today
 * @returns {{state:'frisk'|'kan'|'syk'|'faa'|'gammel', nights:number, date:string, now:number}|null} null når pulsen aldri er målt i søvn */
export function gauge(rows, today) {
  const ok = rows.filter((r) => r.date <= today && (r.sleep_hr || r.resting_hr) && (r.sleep_s ?? 0) >= NIGHT), date = ok[ok.length - 1]?.date; if (!date) return null;
  const nights = Math.min(NIGHTS, ok.filter((r) => r.date > addDays(today, -WINDOW)).length), now = score(rows, date), last = score(rows, addDays(date, -1)) ?? 0;
  const two = now !== null && Math.min(now, last) >= HIGH;
  return { state: nights < NIGHTS ? 'faa' : daysBetween(date, today) > 1 || now === null ? 'gammel' : !two ? 'frisk' : (now + last) / 2 >= SICK ? 'syk' : 'kan', nights, date, now: now ?? 0 };
}
