import { addDays, weekStart } from './dates.js';

// Beregninger. Alt her er dekket av tester.
/** warm: oppvarming, som ikke teller i volum, 1RM eller antall sett. rir: reps igjen, 4 betyr 4 eller flere. @typedef {{kg:number, reps:number, warm?:boolean, rir?:number}} DoneSet */
/** @typedef {'lett'|'middels'|'tung'} Feel */
/** En økt i ukeplanen. detail er fritekst, som «6 km rolig». @typedef {{id:string, date:string, type:'styrke'|'lop'|'annet', templateId:string|null, name:string, detail?:string}} Planned */
/** @typedef {{id:string, sets:DoneSet[]}} DoneExercise */
/**
 * @typedef {Object} Workout
 * @property {string} id
 * @property {string} date dato i norsk tid
 * @property {number|null} start tidspunkt i ms, null når økten er etterregistrert
 * @property {number} durationSec
 * @property {'styrke'|'lop'|'annet'} type
 * @property {string} name
 * @property {string|null} templateId
 * @property {number|null} km
 * @property {DoneExercise[]} exercises
 * @property {'manual'|'garmin'|'polar'|'whoop'} source
 * @property {string|null} garminActivityId id hos Garmin, eller et fast tall laget av id-en hos Polar og WHOOP
 * @property {string} [localStart] klokkeslett der økten ble gjort, fra Garmin
 * @property {string} [sport] Garmins navn på aktiviteten
 * @property {number|null} [avgHr]
 * @property {number|null} [maxHr]
 * @property {{elev?:number, load?:number, cad?:number, effect?:string, zones?:number[], gap?:number|null, temp?:number|null, in?:number}} [gm] det Garmin har regnet ut. zones er sekunder i pulssone 1–5, gap er bakkejustert tempo i sekunder per km, temp er lufttemperatur, in er 1 på mølle. null betyr at det ikke finnes
 * @property {[number, number, number|null, number?][]} [laps] runder: km, sekunder, snittpuls, 1 ved pause
 * @property {[number, number][]} [hr] sekunder fra start, slag i minuttet
 * @property {Feel} [feel] hvor tung økten føltes
 * @property {string} [note]
 * @property {number} createdAt
 * @property {number} updatedAt
 * @property {number} [deletedAt]
 */

/** Settene som teller. @template {{warm?:boolean}} T @param {T[]} sets @returns {T[]} */
export const working = (sets) => sets.filter((s) => !s.warm);
/** Sum av kg × reps. @param {DoneSet[]} sets */
export const setsVolume = (sets) => working(sets).reduce((a, s) => a + s.kg * s.reps, 0);
/** @param {DoneExercise[]} exercises */
export const volume = (exercises) => exercises.reduce((a, e) => a + setsVolume(e.sets), 0);
/** Beregnet 1RM etter Epley. @param {number} kg @param {number} reps */
export const epley = (kg, reps) => (reps > 0 ? kg * (1 + reps / 30) : 0);
/** Høyeste beregnede 1RM blant settene. @param {DoneSet[]} sets */
export const bestOneRm = (sets) => working(sets).reduce((a, s) => Math.max(a, epley(s.kg, s.reps)), 0);

/** Eldst først. Samme dag: rekkefølgen de ble startet eller lagt inn. @param {Workout} a @param {Workout} b */
export const byTime = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.start ?? a.createdAt) - (b.start ?? b.createdAt));

/**
 * Forrige gang øvelsen ble gjort. Når en gammel økt redigeres, telles bare økter før den.
 * @param {Workout[]} log sortert @param {string} exerciseId @param {string} date @param {string|null} [editingId]
 */
export function previous(log, exerciseId, date, editingId) {
  const at = editingId ? log.findIndex((w) => w.id === editingId) : -1;
  for (let i = (at >= 0 ? at : log.length) - 1; i >= 0; i--) {
    if (log[i].date > date) continue;
    const e = log[i].exercises.find((x) => x.id === exerciseId);
    if (e && e.sets.length) return { sets: e.sets, date: log[i].date };
  }
  return null;
}

/** Resultat per økt for én øvelse, eldst først. @param {Workout[]} log @param {string} exerciseId */
export const history = (log, exerciseId) => log.flatMap((w) => {
  const sets = working(w.exercises.find((x) => x.id === exerciseId)?.sets ?? []);
  return sets.length ? [{ date: w.date, sets, kg: Math.max(...sets.map((s) => s.kg)), rm: bestOneRm(sets), vol: setsVolume(sets) }] : [];
});

/** Antall, tid og løpte km. @param {Workout[]} list */
export const totals = (list) => ({
  count: list.length,
  minutes: Math.round(list.reduce((a, w) => a + w.durationSec, 0) / 60),
  runKm: list.filter((w) => w.type === 'lop').reduce((a, w) => a + (w.km || 0), 0),
});

/** Fullførte sett per muskelgruppe fra og med from til og med to. @param {Workout[]} log @param {(id:string) => string} muscleOf @param {string} from @param {string} to */
export function setsPerMuscle(log, muscleOf, from, to) {
  /** @type {Record<string, number>} */ const out = {};
  for (const w of log) if (w.date >= from && w.date <= to) for (const e of w.exercises) { const m = muscleOf(e.id); out[m] = (out[m] || 0) + working(e.sets).length; }
  return out;
}
/** Samlet for løpeturer. Tempo er samlet tid delt på samlet distanse, og puls er vektet etter tid. Mangler det data, er verdien null. @param {Workout[]} log */
export function runSum(log) {
  const runs = log.filter((w) => w.type === 'lop' && w.km), hr = runs.filter((w) => w.avgHr), sec = (/** @type {Workout[]} */ l) => l.reduce((a, w) => a + w.durationSec, 0), km = runs.reduce((a, w) => a + (w.km || 0), 0);
  return { count: runs.length, km, pace: km ? sec(runs) / km : null, hr: hr.length ? hr.reduce((a, w) => a + (w.avgHr || 0) * w.durationSec, 0) / sec(hr) : null };
}
/** Sekunder i pulssone 1–5 for løpeturene, eller null når ingen har målt det. @param {Workout[]} log */
export function zoneSum(log) {
  const z = log.flatMap((w) => (w.type === 'lop' && w.gm?.zones ? [w.gm.zones] : []));
  return z.length ? [0, 1, 2, 3, 4].map((i) => z.reduce((a, x) => a + (x[i] || 0), 0)) : null;
}
/** Løping per uke, eldst først. Den siste er denne uka. @param {Workout[]} log @param {string} today @param {number} weeks */
export const runWeeks = (log, today, weeks) => Array.from({ length: weeks }, (_, i) => {
  const from = addDays(weekStart(today), 7 * (i - weeks + 1)), to = addDays(from, 6);
  return { from, to, ...runSum(log.filter((w) => w.date >= from && w.date <= to)) };
});

const RATE_DAYS = 3;
/** Neste økt appen skal spørre om følelsen på: nyeste løpe- eller styrkeøkt uten svar, lagt inn før appen ble åpnet og ikke eldre enn tre dager.
 * @param {Workout[]} log @param {number} opened da appen ble åpnet @param {string[]} skipped */
export function toRate(log, opened, skipped) {
  // En styrkeøkt fra klokka som også er logget i appen, slås snart sammen med den.
  const twin = (/** @type {Workout} */ w) => w.source !== 'manual' && w.type === 'styrke' && log.some((m) => m.source === 'manual' && m.type === 'styrke' && m.date === w.date);
  return [...log].reverse().find((w) => w.type !== 'annet' && !w.feel && w.createdAt < opened && w.createdAt > opened - RATE_DAYS * 864e5 && !skipped.includes(w.id) && !twin(w)) ?? null;
}
/** Hvilke planlagte økter som er gjort. Hver økt teller for én plan samme dag: først samme faste økt, så samme type. @param {Planned[]} plan @param {Workout[]} log @returns {Set<string>} */
export function planDone(plan, log) {
  /** @type {Set<string>} */ const done = new Set(), used = new Set();
  for (const exact of [true, false]) for (const p of plan) {
    if (done.has(p.id)) continue;
    const w = log.find((x) => !used.has(x.id) && x.date === p.date && x.type === p.type && (!exact || (!!p.templateId && x.templateId === p.templateId)));
    if (w) { done.add(p.id); used.add(w.id); }
  }
  return done;
}
/** Databasen tar høyst 20 000 tegn per post. Planer eldre enn tolv uker fjernes, og de eldste først om det fortsatt er for mye. @param {Planned[]} plan @param {string} today @param {number} [max] */
export function trimPlan(plan, today, max = 18000) {
  const list = plan.filter((p) => p.date >= addDays(today, -84)).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)), size = () => new TextEncoder().encode(JSON.stringify(list)).length;
  while (list.length && size() > max) list.shift();
  return list;
}
