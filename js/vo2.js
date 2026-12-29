// Egne estimater på VO2-maks og 5 km. Klokkas egne tall brukes ikke. Rene funksjoner, dekket av tests/vo2.test.js.
import { comparable, flatPace, WARM } from './form.js';
import { addDays, daysBetween } from './dates.js';
/** @typedef {import('./calc.js').Workout} Workout */
/** @typedef {NonNullable<ReturnType<typeof import('./form.js').runForm>>} Form */

/** Oksygenet det koster å løpe på flatmark, i ml/kg/min. v er meter i minuttet (Daniels og Gilbert). @param {number} v */
export const cost = (v) => -4.6 + 0.182258 * v + 0.000104 * v * v;
/** Hvor stor andel av VO2-maks man kan holde i t minutter (Daniels og Gilbert). @param {number} t */
export const share = (t) => 0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t);
/** Tiden på en distanse når alt er gitt, i sekunder. @param {number} vo2 @param {number} m */
export function raceTime(vo2, m) {
  let lo = m / 500, hi = m / 60;
  for (let i = 0; i < 60; i++) { const t = (lo + hi) / 2; if (cost(m / t) / share(t) > vo2) lo = t; else hi = t; }
  return hi * 60;
}
/** Andelen av makspuls som regnes som å gi nesten alt i t minutter. Lavere på lange turer. @param {number} t */
const allOut = (t) => 0.935 - 0.0005 * t;
/** bias: hvor mye vanlige turer kan bomme for en person. drift: hvor fort formen endrer seg per dag (varians). hard, loose og easy: hvor mye én tur kan bomme. */
export const TUNE = { start: 45, spread: 8, bias: 2, drift: 0.02, hard: 1, loose: 2.5, easy: 3.2 };
/** Makspuls: tredje høyeste måling, så én feilmåling ikke bestemmer. @param {Workout[]} log */
export function topPulse(log) { const l = log.flatMap((w) => (w.type === 'lop' && w.maxHr && w.maxHr < 225 ? [w.maxHr] : [])).sort((a, b) => b - a); return l.length >= 20 ? l[2] : l.length >= 8 ? l[1] : l[0] ?? null; }
/** Vanlig hvilepuls, ut fra nettene med klokka på. @param {{resting_hr:number|null}[]} rows */
export function restPulse(rows) { const l = rows.flatMap((r) => (r.resting_hr ? [r.resting_hr] : [])).sort((a, b) => a - b); return l.length >= 14 ? l[l.length >> 1] : 58; }
/** Det én tur sier om VO2-maks, eller null. En hard tur måler farten rett fram. En vanlig tur regnes om til den tenkte turen, og måler farten mot pulsen der.
 * @param {Workout} w @param {number} max @param {number} rest @param {Form} form @returns {{v:number, sd:number, hard:boolean}|null} */
export function reading(w, max, rest, form) {
  if (!comparable(w) || w.laps?.some((x) => x[3])) return null;
  const t = w.durationSec / 60, hr = Number(w.avgHr);
  if (hr / max >= allOut(t) && t >= 12 && t <= 75) {
    const v = 60000 / (flatPace(w).v * Math.exp(-Math.max(0, form.heat) * Math.max(0, (w.gm?.temp ?? WARM) - WARM)));
    return { v: cost(v) / share(t), sd: w.gm?.gap ? TUNE.hard : TUNE.loose, hard: true };
  }
  const part = (form.hr - rest) / (max - rest);
  return t >= 12 && part > 0.4 && part < 0.95 ? { v: (cost(60000 / Math.exp(form.even(w))) - 3.5) / part + 3.5, sd: TUNE.easy, hard: false } : null;
}
/** @typedef {{date:string, v:number, sd:number, hard:boolean}} Estimate */
/** VO2-maks etter hver tur, eldst først. Formen endrer seg litt fra dag til dag, så nye turer teller mer enn gamle.
 * b er hvor mye vanlige turer bommer for denne personen. Den læres når det finnes harde turer å måle mot.
 * @param {Workout[]} log sortert @param {{resting_hr:number|null}[]} rows @param {Form|null} form @returns {Estimate[]} */
export function estimates(log, rows, form) {
  const max = topPulse(log), rest = restPulse(rows);
  /** @type {Estimate[]} */
  const out = [];
  if (!form || !max || max - rest < 60) return out;
  let x = TUNE.start, b = 0, xx = TUNE.spread ** 2, xb = 0, bb = TUNE.bias ** 2, last = '';
  for (const w of log) {
    const r = reading(w, max, rest, form); if (!r) continue;
    if (last) xx += TUNE.drift * Math.max(0, daysBetween(last, w.date)); last = w.date;
    const h = r.hard ? 0 : 1, s = xx + 2 * h * xb + h * bb + r.sd ** 2, e = r.v - x - h * b, z = Math.abs(e) / Math.sqrt(s), g = z > 2 ? 2 / z : 1;
    const kx = (xx + h * xb) / s, kb = (xb + h * bb) / s; // en tur som skiller seg mye ut, teller mindre
    x += kx * g * e; b += kb * g * e;
    const c = xx + h * xb, d = xb + h * bb; xx -= kx * c; xb -= kx * d; bb -= kb * d;
    out.push({ date: w.date, v: x, sd: Math.sqrt(xx), hard: r.hard });
  }
  return out;
}
const UNSURE = 2.6; // er usikkerheten større enn dette, vises ikke tallet
/** Estimatet på en dato, eller null når det er for usikkert. Jo lenger siden siste tur, jo mer usikkert. @param {Estimate[]} list @param {string} date */
export function capacityAt(list, date) {
  let i = list.length - 1; while (i >= 0 && list[i].date > date) i--;
  if (i < 5) return null;
  const l = list[i], sd = Math.sqrt(l.sd ** 2 + TUNE.drift * daysBetween(l.date, date));
  return sd > UNSURE ? null : { v: l.v, sd, date: l.date };
}
/** 5 km i sekunder, ut fra den siste harde turen, og hvor mye det kan bomme. Vanlige turer bommer med over ett minutt og er ikke nok alene.
 * @param {Estimate[]} list @param {string} today */
export function fiveK(list, today) {
  let i = list.length - 1; while (i >= 0 && !(list[i].hard && list[i].date <= today)) i--;
  const e = list[i]; if (i < 5 || e.date < addDays(today, -120) || e.sd > UNSURE) return null;
  return { date: e.date, time: raceTime(e.v, 5000), off: (raceTime(e.v - e.sd, 5000) - raceTime(e.v + e.sd, 5000)) / 2 };
}
