// Utvalg og snitt av helsedata. Alt her er dekket av tester. Mangler data, er svaret null.
import { addDays, addMonths, daysBetween, daysInMonth, parts } from './dates.js';
/** @typedef {'sleep_s'|'deep_s'|'light_s'|'rem_s'|'awake_s'|'sleep_score'|'sleep_hr'|'breath'|'resting_hr'|'hrv'|'vo2max'|'steps'} Key */
/** Hvordan klokka vurderte delene av natta, se sleepParts i map.js. Finnes bare fra Garmin. @typedef {Partial<Record<'len'|'deep'|'rem'|'awake'|'calm'|'stress', string>>} Parts */
/** @typedef {{date:string, sleep_parts?:Parts|null} & Record<Exclude<Key, 'sleep_hr'|'breath'>, number|null> & Partial<Record<'sleep_hr'|'breath', number|null>>} Day */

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
/** Periodene som kan velges, like for alle målingene. Trening går saktere og har 3 mnd, 6 mnd og 1 år. @type {[number, string][]} */
export const PERIODS = [[7, '1 uke'], [30, '1 mnd'], [365, '1 år']];
/** Perioden delt opp til en graf: dag for dag i opptil 30 dager, eller måned for måned i 12 måneder. v er snittet per dag.
 * Skrittene i dag er ikke ferdig talt, så dagen teller ikke i snitt, men vises for seg. @param {Day[]} rows @param {Key} key @param {string} today @param {number} days 7, 30 eller 365 @returns {{from:string, to:string, v:number|null}[]} */
export function spans(rows, key, today, days) {
  const m = new Map(rows.map((r) => [r.date, r[key] ?? null]));
  const last = lastWhole(key, today);
  if (days <= 30) return Array.from({ length: days }, (_, i) => { const d = addDays(today, i - days + 1); return { from: d, to: d, v: m.get(d) ?? null }; });
  const of = (/** @type {string} */ from, /** @type {string} */ to) => { /** @type {(number|null)[]} */ const l = []; for (let d = from; d <= to && d <= last; d = addDays(d, 1)) l.push(m.get(d) ?? null); return { from, to, v: mean(l) }; };
  return Array.from({ length: 12 }, (_, i) => { const ym = addMonths(today.slice(0, 7), i - 11), { y, m: mm } = parts(ym + '-01'); return of(ym + '-01', `${ym}-${daysInMonth(y, mm)}`); });
}

/** Delene av natta, sagt slik man ville sagt det selv: hvem, verbet og resten. Først når delen var dårlig, så når den var litt svak, og til slutt når den var bra. @typedef {[string, string, string]} Say */
/** @type {Record<string, [Say, Say, Say]>} */
const SAY = {
  len: [['du', 'sov', 'for kort'], ['du', 'sov', 'litt kort'], ['du', 'sov', 'lenge nok']],
  rem: [['du', 'fikk', 'lite REM-søvn'], ['du', 'fikk', 'litt lite REM-søvn'], ['du', 'fikk', 'godt med REM-søvn']],
  deep: [['du', 'fikk', 'lite dyp søvn'], ['du', 'fikk', 'litt lite dyp søvn'], ['du', 'fikk', 'godt med dyp søvn']],
  awake: [['du', 'våknet', 'mange ganger'], ['du', 'våknet', 'noen ganger'], ['du', 'våknet', 'lite']],
  calm: [['du', 'sov', 'urolig'], ['du', 'sov', 'litt urolig'], ['du', 'sov', 'rolig']],
  stress: [['kroppen', 'var', 'stresset'], ['kroppen', 'var', 'litt stresset'], ['kroppen', 'hvilte', 'godt']],
};
/** @type {Say} */ const LONG = ['du', 'sov', 'litt vel lenge'];
/** Én setning av det som er likt først og det som står imot, bundet sammen med «men». Hvem og verbet gjentas ikke når de er de samme. @param {Say[]} first @param {Say[]} but */
function sentence(first, but) {
  const all = [...first, ...but]; if (!all.length) return '';
  const text = all.map((c, i) => {
    const p = all[i - 1]; if (!p) return c.join(' ');
    const same = p[0] === c[0], rest = !same ? c.join(' ') : p[1] === c[1] ? c[2] : `${c[1]} ${c[2]}`;
    return first.length && i === first.length ? `, men ${rest}` : same ? ` og ${rest}` : `, og ${rest}`;
  }).join('');
  return `${text[0].toUpperCase()}${text.slice(1)}.`;
}
/** Hvorfor søvnscoren ble som den ble: høyst tre ting, i én setning. Tom når klokka ikke har vurdert natta. Klokka oppgir ikke hvor mye hver del teller, så teksten sier aldri antall poeng. @param {Day} r */
export function whySleep(r) {
  const p = /** @type {Record<string, string>} */ (r.sleep_parts ?? {}), score = r.sleep_score; if (!score) return '';
  const order = Object.keys(SAY), rank = (/** @type {string} */ k) => 'PFGE'.indexOf((p[k] ?? 'G')[0]), say = (/** @type {string} */ k) => SAY[k][Math.min(2, rank(k))];
  // Mer REM eller dyp søvn enn anbefalt er ikke noe å trekke fram. En for lang natt får sin egen tekst.
  const weak = order.filter((k) => p[k] && rank(k) < 2 && !p[k].endsWith('+')).sort((a, b) => rank(a) - rank(b)), fine = order.filter((k) => p[k] && rank(k) > 1).sort((a, b) => rank(b) - rank(a));
  const long = p.len?.endsWith('+') && rank('len') < 2;
  if (score >= 80) {
    const good = [...fine.filter((k) => k === 'len'), ...fine.filter((k) => k !== 'len')].slice(0, 2), bad = weak.filter((k) => score < 90 || rank(k) === 0)[0];
    return sentence(good.map(say), bad ? [say(bad)] : long ? [LONG] : []);
  }
  const down = weak.length ? weak.slice(0, 2).map(say) : long ? [LONG] : [];
  return sentence(down, fine[0] && p.len?.[0] !== 'P' ? [say(fine[0])] : []);
}
