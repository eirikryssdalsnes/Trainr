// Utvalg og snitt av helsedata. Alt her er dekket av tester. Mangler data, er svaret null.
import { addDays, addMonths, daysBetween, daysInMonth, parts, weekStart } from './dates.js';
/** @typedef {'sleep_s'|'deep_s'|'light_s'|'rem_s'|'awake_s'|'sleep_score'|'resting_hr'|'hrv'|'vo2max'|'steps'} Key */
/** Hvordan klokka vurderte delene av natta, se sleepParts i map.js. Finnes bare fra Garmin. @typedef {Partial<Record<'len'|'deep'|'rem'|'awake'|'calm'|'stress', string>>} Parts */
/** @typedef {{date:string, sleep_parts?:Parts|null} & Record<Key, number|null>} Day */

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
/** Siste dag som er ferdig målt. @param {Key} key @param {string} today */
export const lastWhole = (key, today) => (key === 'steps' ? addDays(today, -1) : today);
/** Periodene som kan velges. Søvn vises som en liste, og har lengre perioder. @param {Key} key @returns {[number, string][]} */
export const periodsOf = (key) => (key === 'sleep_s' ? [[28, '4 uker'], [91, '3 mnd'], [365, '1 år']] : [[7, '1 uke'], [30, '1 mnd'], [365, '1 år']]);
/** Perioden delt opp til en graf: dag for dag i opptil 30 dager, uke for uke i 13 uker, eller måned for måned i 12 måneder. v er snittet per dag.
 * Skrittene i dag er ikke ferdig talt, så dagen teller ikke i snitt, men vises for seg. @param {Day[]} rows @param {Key} key @param {string} today @param {number} days 7, 28, 30, 91 eller 365 @returns {{from:string, to:string, v:number|null}[]} */
export function spans(rows, key, today, days) {
  const m = new Map(rows.map((r) => [r.date, r[key] ?? null]));
  const last = lastWhole(key, today);
  if (days <= 30) return Array.from({ length: days }, (_, i) => { const d = addDays(today, i - days + 1); return { from: d, to: d, v: m.get(d) ?? null }; });
  const of = (/** @type {string} */ from, /** @type {string} */ to) => { /** @type {(number|null)[]} */ const l = []; for (let d = from; d <= to && d <= last; d = addDays(d, 1)) l.push(m.get(d) ?? null); return { from, to, v: mean(l) }; };
  if (days === 91) return Array.from({ length: 13 }, (_, i) => { const d = addDays(weekStart(today), 7 * (i - 12)); return of(d, addDays(d, 6)); });
  return Array.from({ length: 12 }, (_, i) => { const ym = addMonths(today.slice(0, 7), i - 11), { y, m: mm } = parts(ym + '-01'); return of(ym + '-01', `${ym}-${daysInMonth(y, mm)}`); });
}

/** Det som trakk ned, som navn og som setning. Først når delen var dårlig, så når den var litt svak. @type {Record<string, [string, string, string, string]>} */
const WEAK = {
  len: ['kort natt', 'litt kort natt', 'natta var for kort', 'natta var litt kort'],
  rem: ['lite REM', 'litt lite REM', 'det var lite REM', 'det var litt lite REM'],
  deep: ['lite dyp søvn', 'litt lite dyp søvn', 'det var lite dyp søvn', 'det var litt lite dyp søvn'],
  awake: ['mange oppvåkninger', 'noen oppvåkninger', 'du våknet mange ganger', 'du våknet noen ganger'],
  calm: ['urolig søvn', 'litt urolig søvn', 'søvnen var urolig', 'søvnen var litt urolig'],
  stress: ['høyt stress', 'litt høyt stress', 'stresset var høyt', 'stresset var litt høyt'],
};
/** Det som var bra, som navn og som setning. @type {Record<string, [string, string]>} */
const FINE = { len: ['lang nok natt', 'Lengden var bra'], rem: ['god REM-søvn', 'REM-søvnen var bra'], deep: ['god dyp søvn', 'Dyp søvn var bra'], awake: ['få oppvåkninger', 'Du våknet lite'], calm: ['rolig søvn', 'Du sov rolig'], stress: ['lavt stress', 'Stresset var lavt'] };
const up = (/** @type {string} */ s) => s[0].toUpperCase() + s.slice(1);
/** Hvorfor søvnscoren ble som den ble: høyst tre ting. Tom når klokka ikke har vurdert natta. Klokka oppgir ikke hvor mye hver del teller, så teksten sier aldri antall poeng. @param {Day} r */
export function whySleep(r) {
  const p = /** @type {Record<string, string>} */ (r.sleep_parts ?? {}), score = r.sleep_score; if (!score) return '';
  const order = Object.keys(WEAK), rank = (/** @type {string} */ k) => 'PFGE'.indexOf((p[k] ?? 'G')[0]);
  // Mer REM eller dyp søvn enn anbefalt er ikke noe å trekke fram. En for lang natt får sin egen setning.
  const weak = order.filter((k) => p[k] && rank(k) < 2 && !p[k].endsWith('+')).sort((a, b) => rank(a) - rank(b)), fine = order.filter((k) => p[k] && rank(k) > 1).sort((a, b) => rank(b) - rank(a));
  const long = p.len?.endsWith('+') && rank('len') < 2, noun = (/** @type {string} */ k) => WEAK[k][rank(k)], says = (/** @type {string} */ k) => WEAK[k][2 + rank(k)];
  if (score >= 80) {
    const len = fine.includes('len'), best = fine.filter((k) => k !== 'len').slice(0, 2).map((k) => FINE[k][0]), bad = weak.filter((k) => score < 90 || rank(k) === 0)[0];
    const good = len ? `Lang nok natt${best.length ? ` med ${best.join(' og ')}` : ''}.` : best.length ? `${up(best.join(' og '))} løftet scoren.` : '';
    return [good, bad ? `${up(says(bad))}.` : long ? 'Natta var i lengste laget.' : ''].filter(Boolean).join(' ');
  }
  const [a, b] = weak, good = fine[0] && p.len?.[0] !== 'P' ? `${FINE[fine[0]][1]}.` : '';
  const down = !a ? (long ? 'Natta var i lengste laget.' : '') : a === 'len' ? `${up(says(a))}${b ? `, og ${says(b)}` : ''}.` : !b ? `${up(noun(a))} trakk ned.` : rank(a) < rank(b) ? `${up(noun(a))} trakk mest ned, og ${says(b)}.` : `${up(noun(a))} og ${noun(b)} trakk ned.`;
  return [down, good].filter(Boolean).join(' ');
}
