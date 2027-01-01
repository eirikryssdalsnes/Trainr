// Det appen sier fra om: én setning etter økten, og kollisjoner i ukeplanen. Rene funksjoner, dekket av tests/insight.test.js.
import { addDays, daysBetween } from './dates.js';
import { history, progressOf, working } from './calc.js';
import { num, pace } from './format.js';
/** @typedef {import('./calc.js').Workout} Workout */
/** @typedef {import('./calc.js').DoneSet} DoneSet */
/** @typedef {import('./calc.js').Planned} Planned */
/** @typedef {{name:string, kind?:'body'|'time', muscle:string}} Info */

/** Kommentaren gjelder økten som nettopp er gjort. Etter to dager sier den ikke noe man kan bruke. @param {string} date @param {string} today */
export const current = (date, today) => { const n = daysBetween(date, today); return n >= 0 && n <= 2; };
const STALE = 84; // dager. Er det gått lenger tid, sier øktene mer om en pause enn om treningen
const COUNT = ['', '', '', 'tre', 'fire', 'fem', 'seks', 'sju', 'åtte', 'ni', 'ti'];
const mean = (/** @type {DoneSet[]} */ l) => l.reduce((a, s) => a + s.reps, 0) / l.length;
/** Det som er verdt å si om vekten man trente med: at den gikk opp etter å ha vært lik lenge, eller at den har stått stille. Ellers null. Handler aldri om rekorder eller enkeltsett.
 * @param {Workout} w @param {Workout[]} before øktene før denne, eldst først @param {(id:string) => Info} info */
function strength(w, before, info) {
  /** @type {{rank:number, size:number, text:string}[]} */ const found = [];
  for (const id of new Set(w.exercises.map((e) => e.id))) {
    const x = info(id), name = x.name.toLowerCase(); if (x.kind) continue;
    const now = progressOf(history([w], id)).marks[0], old = progressOf(history(before, id)).marks.reverse(); if (!now?.v || !old.length) continue;
    const run = (/** @type {number} */ kg) => { const n = old.findIndex((m) => m.v !== kg); return n < 0 ? old.length : n; }, recent = (/** @type {number} */ n) => daysBetween(old[n - 1].date, w.date) <= STALE;
    const held = run(old[0].v), here = run(now.v);
    if (now.v > old[0].v && held >= 3 && recent(held)) found.push({ rank: 1, size: held, text: `Du økte til ${num(now.v)} kg i ${name} etter ${COUNT[held] ?? held} økter på ${num(old[0].v)} kg.` });
    // Nøyaktig fem økter på samme vekt, så det sies én gang. Har repsene økt, er det framgang, og da sies det ikke.
    if (here === 4 && recent(4) && daysBetween(old[3].date, w.date) >= 21 && mean(now.sets) < mean(old[3].sets) + 0.5) found.push({ rank: 2, size: 1, text: `Du har ligget på ${num(now.v)} kg i ${name} de siste fem øktene.` });
  }
  return found.sort((a, b) => a.rank - b.rank || b.size - a.size)[0]?.text ?? null;
}
const COST = 20; // sekunder per km før bakker og varme er verdt å nevne
const HIGH = 1.3; // så langt over det ventede pulsen må ligge, målt i hvor mye turene vanligvis spriker
const MONTH = 28, HALF = 180; // dager
/** Det i treningen som forklarer høy puls: lite løping i det siste, eller en hard tur dagen før. null når ingen av dem er tydelig. @param {Workout} w @param {Workout[]} log */
function reason(w, log) {
  const runs = log.filter((x) => x.type === 'lop' && x.km && x.date < w.date).map((x) => ({ w: x, km: Number(x.km), ago: daysBetween(x.date, w.date) })); if (!runs.length) return null;
  const sum = (/** @type {number} */ from, /** @type {number} */ to) => runs.reduce((a, r) => a + (r.ago >= from && r.ago <= to ? r.km : 0), 0), span = Math.min(HALF, Math.max(...runs.map((r) => r.ago)) - MONTH);
  // Det vanlige er snittet for halvåret før. Uten minst tre måneder å sammenligne med vet vi ikke hva som er vanlig.
  const now = sum(1, MONTH), usual = span >= 90 ? sum(MONTH + 1, MONTH + span) / span * MONTH : 0;
  if (usual >= 15 && now < usual * 0.4) return now < 1 ? 'etter en lang pause fra løpingen' : 'når du har løpt lite i det siste';
  const mid = (/** @type {number[]} */ l) => [...l].sort((a, b) => a - b)[l.length >> 1], half = runs.filter((r) => r.ago <= HALF), loads = half.flatMap((r) => r.w.gm?.load ?? []);
  const hard = half.find((r) => r.ago === 1 && half.length >= 6 && (r.km >= mid(half.map((x) => x.km)) * 1.5 || (loads.length >= 6 && (r.w.gm?.load ?? 0) >= mid(loads) * 1.3)));
  return hard ? `dagen etter en ${hard.km >= mid(half.map((x) => x.km)) * 1.5 ? 'lang' : 'hard'} tur` : null;
}
/** @param {Workout} w @param {Workout[]} log @param {NonNullable<ReturnType<typeof import('./form.js').runForm>>} form */
function run(w, log, form) {
  const l = form.look(w), five = (/** @type {number} */ n) => Math.round(n / 5) * 5, hot = l.warm >= 5, hilly = l.hills >= 5;
  if (l.hills + l.warm < COST) {
    // Bakker og varme er alt trukket fra i off. Høy puls nevnes bare når treningen viser hvorfor. Intervaller gir høy puls og rolig snitt, så de kan ikke vurderes slik.
    const broken = w.laps?.some((x) => x[3]) || ['VO2MAX', 'ANAEROBIC_CAPACITY', 'SPEED'].includes(w.gm?.effect ?? ''), why = l.off !== null && l.off > HIGH && !broken ? reason(w, log) : null;
    return why && `Pulsen var høyere enn den pleier i dette tempoet. Det er naturlig ${why}.`;
  }
  return `${hot && hilly ? 'Varmen og bakkene' : hot ? 'Varmen' : 'Bakkene'} kostet deg rundt ${five(l.hills + l.warm)} sekunder per km. Uten ${hot && !hilly ? 'den' : 'dem'} ville tempoet vært rundt ${pace(l.even)}.`;
}
/** Én setning om økten, bare når den sier noe tallene ikke viser. Ellers null. @param {Workout} w @param {Workout[]} log sortert @param {(id:string) => Info} info @param {ReturnType<typeof import('./form.js').runForm>} form */
export function insight(w, log, info, form) {
  if (w.type === 'styrke') { const i = log.findIndex((x) => x.id === w.id); return strength(w, i < 0 ? log : log.slice(0, i), info); }
  return w.type === 'lop' && form && w.km && w.avgHr && !w.gm?.in && w.durationSec >= 600 && w.km >= 2 ? run(w, log, form) : null;
}

const LEG_SETS = 5, SMALL = ['kneboyfri', 'ettbeinsbro', 'tahev', 'tahevsitt', 'tahevpress', 'abduksjon', 'adduksjon', 'setekabel'];
/** Er dette en tung beinøkt? Tåhev og hofteøvelser teller ikke, markløft gjør det. @param {{id:string, sets:number}[]} list @param {(id:string) => Info} info */
export const heavyLegs = (list, info) => list.reduce((a, e) => a + (!SMALL.includes(e.id) && (info(e.id).muscle === 'Bein' || e.id === 'mark') ? e.sets : 0), 0) >= LEG_SETS;
/** @param {string} text */
export const legText = (text) => /bein|underkropp|knebøy|markløft|\blegs?\b/i.test(text);
/** Hard tur ut fra det som er skrevet. Tempo alene teller ikke når det også står rolig. @param {string} text */
export const hardRun = (text) => /intervall|terskel|fartlek|konkurranse|maraton|langtur|langkjøring|bakke|\bdrag\b|\bløp\s*test|\bhard|\bmaks|\d\s*[x×]\s*\d/i.test(text) || (/tempo/i.test(text) && !/rolig|lett|restitusjon/i.test(text));
/** Harde løpeturer med tung beinøkt dagen før, planlagt eller gjort. @param {Planned[]} plan @param {Workout[]} log @param {(p:Planned) => boolean} legs @param {(id:string) => Info} info @returns {Set<string>} */
export function clashes(plan, log, legs, info) {
  const days = new Set([...plan.filter((p) => p.type === 'styrke' && legs(p)).map((p) => p.date), ...log.filter((w) => w.type === 'styrke' && heavyLegs(w.exercises.map((e) => ({ id: e.id, sets: working(e.sets).length })), info)).map((w) => w.date)]);
  return new Set(plan.filter((p) => p.type === 'lop' && hardRun(`${p.name} ${p.detail ?? ''}`) && days.has(addDays(p.date, -1))).map((p) => p.id));
}
