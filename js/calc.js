import { addDays, weekStart } from './dates.js';
import { hasSpeed as speedy, isCourt, liftSport } from '../supabase/functions/garmin/map.js';
import { gather, pairsIn } from './superset.js';
import { sportIcon } from './data/sports.js';

// Beregninger. Alt her er dekket av tester.
/** warm: oppvarming, som ikke teller i framgang eller antall sett. @typedef {{kg:number, reps:number, warm?:boolean}} DoneSet */
/** En økt i ukeplanen. detail er fritekst, som «6 km rolig». @typedef {{id:string, date:string, type:'styrke'|'lop'|'annet', templateId:string|null, name:string, detail?:string, sport?:string}} Planned */
/** pair: likt tall på de to øvelsene i et supersett. @typedef {{id:string, sets:DoneSet[], pair?:number}} DoneExercise */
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
 * @property {string} [sport] Garmins navn på aktiviteten. På økter man legger inn selv, er det idretten som er valgt
 * @property {string} [pick] idretten brukeren har valgt på en økt fra klokka. Den går foran sport, som ikke røres
 * @property {number|null} [avgHr]
 * @property {number|null} [maxHr]
 * @property {{elev?:number, load?:number, cad?:number, effect?:string, zones?:number[], gap?:number|null, temp?:number|null, in?:number, mv?:number|null, down?:number|null, top?:number|null, runs?:number, runKm?:number, fast?:number}} [gm] det Garmin har regnet ut. zones er sekunder i pulssone 1–5, mv er sekunder i bevegelse, gap er bakkejustert tempo i sekunder per km, temp er lufttemperatur, in er 1 på mølle, down er høydemeter ned, top er høyeste punkt, og runs, runKm og fast er antall nedkjøringer, km ned og toppfart i km/t i alpint. null betyr at det ikke finnes
 * @property {[number, number, number|null, number?][]} [laps] runder: km, sekunder, snittpuls, 1 ved pause
 * @property {[number, number][]} [hr] sekunder fra start, slag i minuttet
 * @property {1} [ownKm] distansen på en klokkeøkt er skrevet inn av brukeren
 * @property {string} [raw] navnet fra klokka, når brukeren har skrevet et eget
 * @property {string} [note]
 * @property {number} createdAt
 * @property {number} updatedAt
 * @property {number} [deletedAt]
 */

/** Settene som teller. @template {{warm?:boolean}} T @param {T[]} sets @returns {T[]} */
export const working = (sets) => sets.filter((s) => !s.warm);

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
    if (e && e.sets.length) { const w = log[i]; return { sets: e.sets, date: w.date, at: w.start ? w.start + w.durationSec * 1000 : w.createdAt }; }
  }
  return null;
}

/** @typedef {{kg:number, reps:number, date:string, at:number}} Own vekt brukeren har lagt inn utenom øktene */
/** Vekten som er lagt inn utenom øktene, når den er nyere enn siste økt med øvelsen. @param {{date:string, at:number}|null} last @param {Own|undefined} own @param {string} [date] */
export const ownNow = (last, own, date) => (own && !(date && own.date > date) && (!last || own.date > last.date || (own.date === last.date && own.at > last.at)) ? own : null);
/** Tyngste sett, og flest reps når vekten er lik. @template {DoneSet} T @param {T[]} sets @returns {T|undefined} */
export const topSet = (sets) => working(sets).reduce((/** @type {T|undefined} */ a, s) => (!a || s.kg > a.kg || (s.kg === a.kg && s.reps > a.reps) ? s : a), undefined);

/** Resultat per økt for én øvelse, eldst først. @param {Workout[]} log @param {string} exerciseId */
export const history = (log, exerciseId) => log.flatMap((w) => {
  const sets = working(w.exercises.find((x) => x.id === exerciseId)?.sets ?? []);
  return sets.length ? [{ date: w.date, sets, kg: Math.max(...sets.map((s) => s.kg)) }] : [];
});

/** Siste gang hver øvelse ble gjort, nyeste først. @param {Workout[]} log sortert @returns {{id:string, date:string, sets:DoneSet[]}[]} */
export function lastResults(log) {
  /** @type {Map<string, {id:string, date:string, sets:DoneSet[]}>} */ const m = new Map();
  for (let i = log.length - 1; i >= 0; i--) for (const e of log[i].exercises) { const sets = working(e.sets); if (sets.length && !m.has(e.id)) m.set(e.id, { id: e.id, date: log[i].date, sets }); }
  return [...m.values()];
}
/** Vekten man trente med: den flest sett ble gjort på, og den tyngste når det er likt. Ett tungt sett på slutten endrer den ikke. @param {DoneSet[]} sets */
export function workWeight(sets) { const n = (/** @type {number} */ kg) => sets.filter((s) => s.kg === kg).length; return sets.reduce((a, s) => (n(s.kg) > n(a) || (n(s.kg) === n(a) && s.kg > a) ? s.kg : a), sets[0]?.kg ?? 0); }
/** v: arbeidsvekten, eller reps eller sekunder i alt. sets er settene tallet gjelder. @typedef {{date:string, v:number, sets:DoneSet[]}} Mark */
/** Hva man trente med i hver økt. Kroppsvekt med ekstra kg følger vekten når den ble brukt sist.
 * @param {{date:string, sets:DoneSet[]}[]} H fra history @param {'body'|'time'} [kind] @returns {{heavy:boolean, marks:Mark[]}} */
export function progressOf(H, kind) {
  const heavy = !kind || (kind === 'body' && !!H[H.length - 1]?.sets.some((s) => s.kg > 0));
  return { heavy, marks: H.flatMap(({ date, sets }) => {
    if (!heavy) return [{ date, v: sets.reduce((a, s) => a + s.reps, 0), sets }];
    const l = kind ? sets.filter((s) => s.kg > 0) : sets, v = workWeight(l); return l.length ? [{ date, v, sets: l.filter((s) => s.kg === v) }] : [];
  }) };
}

/** Antall, tid og løpte km. @param {Workout[]} list */
export const totals = (list) => ({
  count: list.length,
  minutes: Math.round(list.reduce((a, w) => a + w.durationSec, 0) / 60),
  runKm: list.filter((w) => w.type === 'lop').reduce((a, w) => a + (w.km || 0), 0),
});

/** @typedef {{main:string[], help:string[]}} Work */
/** Sett per muskel. Et sett teller 1 for primære muskler og ½ for sekundære. Oppvarming teller ikke. @param {Workout['exercises']} list @param {(id:string) => Work} workOf @param {Record<string, number>} [out] legges til her */
export function muscleSets(list, workOf, out = {}) {
  for (const e of list) { const n = working(e.sets).length, { main, help } = workOf(e.id); if (!n) continue; for (const m of main) out[m] = (out[m] || 0) + n; for (const m of help) out[m] = (out[m] || 0) + n / 2; }
  return out;
}
/** Det hver øvelse la til i figuren, i rekkefølgen de ble gjort: musklene som fikk en ny farge. Øvelser som ikke endret noe, er ikke med. @param {Workout['exercises']} list @param {(id:string) => Work} workOf @param {number[]} limits @returns {Record<string, number>[]} */
export function toneSteps(list, workOf, limits) {
  /** @type {Record<string, number>} */ const sum = {};
  /** @type {Record<string, number>} */ const was = {};
  return list.map((e) => { muscleSets([e], workOf, sum); const step = Object.fromEntries(Object.entries(sum).map(([m, n]) => /** @type {[string, number]} */ ([m, tone(n, limits)])).filter(([m, t]) => was[m] !== t)); Object.assign(was, step); return step; }).filter((s) => Object.keys(s).length);
}
/** Øvelsene som ga settene til én muskel. En øvelse som er gjort to ganger, slås sammen. @param {Workout['exercises']} list @param {(id:string) => Work} workOf @param {string} muscle */
export function setsFrom(list, workOf, muscle) {
  /** @type {Map<string, {id:string, sets:number, counts:number}>} */ const out = new Map();
  for (const e of list) { const n = working(e.sets).length, w = workOf(e.id), k = w.main.includes(muscle) ? 1 : w.help.includes(muscle) ? 0.5 : 0; if (!n || !k) continue; const o = out.get(e.id); out.set(e.id, { id: e.id, sets: n + (o?.sets ?? 0), counts: n * k + (o?.counts ?? 0) }); }
  return [...out.values()].sort((a, b) => b.counts - a.counts);
}
/** Grensene for «Trent» og «Godt trent», i sett per muskel. En uke trenger mer enn én økt. */
export const SESSION = [2, 4], WEEK = [4, 10];
/** Fast skala for fargene: 1 er aktivert, 2 trent og 3 godt trent. @param {number} sets @param {number[]} [limits] */
export const tone = (sets, limits = SESSION) => (sets >= limits[1] ? 3 : sets >= limits[0] ? 2 : sets > 0 ? 1 : 0);
/** De siste sju dagene, eldst først, med øktene hver dag. Den siste er i dag. @param {Workout[]} log sortert @param {string} today */
export function lastWeek(log, today) {
  const days = Array.from({ length: 7 }, (_, i) => { const date = addDays(today, i - 6), list = log.filter((w) => w.date === date); return { date, list, minutes: totals(list).minutes }; });
  return { days, ...totals(days.flatMap((d) => d.list)) };
}
/** Hvor lang søylen til en runde er, 0–1. Den raskeste er 1, og dobbelt så tregt er 0,5. @param {[number, number, number|null, number?][]} laps */
export function lapBars(laps) {
  const p = laps.map(([km, s]) => (km && s / km < 1200 ? s / km : null)), best = Math.min(...p.flatMap((x, i) => (x && !laps[i][3] ? [x] : [])), Infinity);
  return p.map((x) => (x ? Math.min(1, (best === Infinity ? x : best) / x) : 0));
}
/** En økt som er gjort, som fast økt: øvelsene i samme rekkefølge, antall arbeidssett og repsene som ble gjort flest ganger. @param {Workout['exercises']} list @returns {{exercises:string[], plan:Record<string, {sets:number, reps:number}>, pairs?:[string, string][]}} */
export function asTemplate(list) {
  /** @type {Map<string, number[]>} */ const reps = new Map();
  for (const e of list) { const r = working(e.sets).map((s) => s.reps); if (r.length) reps.set(e.id, [...(reps.get(e.id) ?? []), ...r]); }
  const most = (/** @type {number[]} */ r) => r.reduce((a, b) => (r.filter((x) => x === b).length > r.filter((x) => x === a).length ? b : a));
  const pairs = pairsIn(list.filter((e) => reps.has(e.id)));
  return { exercises: gather([...reps.keys()], pairs), ...(pairs.length ? { pairs } : {}), plan: Object.fromEntries([...reps].map(([id, r]) => [id, { sets: Math.min(12, r.length), reps: Math.min(600, most(r)) }])) };
}
/** Når hver øvelse sist ble gjort. @param {Workout[]} log sortert @returns {Map<string, string>} */
export function lastDone(log) { const out = new Map(); for (const w of log) for (const e of w.exercises) if (working(e.sets).length) out.set(e.id, w.date); return out; }
/** Rekkefølgen i øvelseslista: det som ble gjort sist, øverst. Så det som aldri er gjort, likest først når noe skal byttes ut. @param {string[]} ids @param {Map<string, string>} done @param {(id:string) => number} [like] */
export function suggest(ids, done, like = () => 0) {
  const at = (/** @type {string} */ id) => done.get(id) ?? '';
  return ids.map((id, i) => ({ id, i })).sort((a, b) => (at(b.id) > at(a.id) ? 1 : at(b.id) < at(a.id) ? -1 : (at(a.id) ? 0 : like(b.id) - like(a.id)) || a.i - b.i)).map((x) => x.id);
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

/** Planlagt tennis er ikke gjort med en skitur. Er idretten ukjent hos en av dem, holder det at begge er «annet». @param {Planned} p @param {Workout} w @param {boolean} exact */
const sameSport = (p, w, exact) => { if (p.type !== 'annet') return true; const a = sportIcon(p.sport ?? p.name), b = sportIcon(sportOf(w)); return a === b || (!exact && (a === 'klokke' || b === 'klokke')); };
/** Hvilke planlagte økter som er gjort. Hver økt teller for én plan samme dag: først samme faste økt, så samme type. @param {Planned[]} plan @param {Workout[]} log @returns {Set<string>} */
export function planDone(plan, log) {
  /** @type {Set<string>} */ const done = new Set(), used = new Set();
  for (const exact of [true, false]) for (const p of plan) {
    if (done.has(p.id)) continue;
    const w = log.find((x) => !used.has(x.id) && x.date === p.date && x.type === p.type && sameSport(p, x, exact) && (!exact || p.type === 'annet' || (!!p.templateId && x.templateId === p.templateId)));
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

/** Hva slags idrett det er: den brukeren har valgt, ellers den klokka oppga. Vet ikke klokka det, brukes navnet klokka ga, aldri det brukeren skriver. Gamle økter uten idrett går på navnet til de lagres på nytt. @param {Workout} w */
export const sportOf = (w) => { const watch = !!w.source && w.source !== 'manual'; return w.pick || (w.sport && !(watch && w.sport === 'other') ? w.sport : (watch && w.raw) || w.name); };
/** Om farten sier noe. Gjelder langrenn, rulleski og gange, ikke ballspill, alpint og lignende. @param {Workout} w */
export const hasSpeed = (w) => !!w.km && w.type === 'annet' && speedy(sportOf(w));
/** Alpint fra klokka, der heisen er med i tallene. @param {Workout} w */
export const byLift = (w) => w.type === 'annet' && w.source !== 'manual' && liftSport(sportOf(w));
/** Distansen som vises. Klokka bommer i ballspill, og i alpint er heisen med, så der brukes bare nedkjøringene. Det brukeren har skrevet selv, gjelder alltid. @param {Workout} w @returns {number|null} */
export const kmShown = (w) => (w.type !== 'annet' || w.source === 'manual' || w.ownKm ? w.km : isCourt(sportOf(w)) ? null : liftSport(sportOf(w)) ? w.gm?.runKm ?? null : w.km);
/** Høydemeter opp, uten heisen. @param {Workout} w */
export const upShown = (w) => (byLift(w) ? 0 : w.gm?.elev ?? 0);
/** Sekunder i bevegelse. Mangler tallet, eller er det urimelig, brukes hele tiden. @param {Workout} w */
export const movingSec = (w) => { const m = w.gm?.mv ?? 0; return m >= w.durationSec * 0.4 && m < w.durationSec ? m : w.durationSec; };
/** Fart i km/t uten pauser. @param {Workout} w */
export const speed = (w) => Number(w.km) / movingSec(w) * 3600;
/** Farten med én desimal, også når den er 12,0. @param {number} v */
export const speedText = (v) => v.toFixed(1).replace('.', ',');
