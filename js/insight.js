// Det appen sier fra om: framgang ved lik innsats, én setning etter økten, og kollisjoner i ukeplanen. Rene funksjoner, dekket av tests/insight.test.js.
import { addDays, daysBetween, longDate } from './dates.js';
import { epley, working } from './calc.js';
import { pace, setsText } from './format.js';
/** @typedef {import('./calc.js').Workout} Workout */
/** @typedef {import('./calc.js').DoneSet} DoneSet */
/** @typedef {import('./calc.js').Planned} Planned */
/** @typedef {{name:string, kind?:'body'|'time', muscle:string}} Info */

const rir = (/** @type {number|undefined} */ n) => (Number(n) >= 4 ? '4+' : String(n));
/**
 * Samme vekt i samme sett, to ganger: hvor mange flere reps det var i deg. Reps og reps igjen legges sammen.
 * «4+» er en nedre grense, så da telles settet bare når retningen er sikker.
 * @param {DoneSet[]} now @param {DoneSet[]} before
 */
export function effort(now, before) {
  const a = working(now), b = working(before);
  const pairs = a.flatMap((s, i) => {
    const p = b[i]; if (!p || p.kg !== s.kg || s.rir === undefined || p.rir === undefined) return [];
    const d = s.reps + s.rir - p.reps - p.rir, open = s.rir >= 4, was = p.rir >= 4;
    return (open && was) || (open && d < 0) || (was && d > 0) ? [] : [{ d, now: s, before: p }];
  });
  if (!pairs.length) return null;
  const diff = pairs.reduce((s, p) => s + p.d, 0) / pairs.length, top = pairs.reduce((x, p) => (Math.sign(p.d) === Math.sign(diff) && Math.abs(p.d) > Math.abs(x.d) ? p : x));
  // Reps igjen er et anslag. Ett sett som skiller med én, sier ingenting.
  return { diff, top, clear: Math.abs(diff) >= 1 && (pairs.length > 1 || Math.abs(diff) >= 2) };
}
/** Øktene med øvelsen, eldst først. @param {Workout[]} log @param {string} id */
const times = (log, id) => log.flatMap((w) => { const sets = working(w.exercises.find((e) => e.id === id)?.sets ?? []); return sets.length ? [{ date: w.date, sets }] : []; });
/** Siste økt med reps igjen, mot den eldste i perioden med samme vekt. @param {Workout[]} log @param {string} id @param {string} from */
export function effortSince(log, id, from) {
  const H = times(log, id).filter((h) => h.date >= from), last = [...H].reverse().find((h) => h.sets.some((s) => s.rir !== undefined)); if (!last) return null;
  for (const h of H) { if (h === last) return null; const e = effort(last.sets, h.sets); if (e) return { ...e, from: h.date, to: last.date }; }
  return null;
}
/** '80 kg × 8 med 3 igjen' @param {DoneSet} s @param {Info['kind']} kind */
export const setText = (s, kind) => `${setsText([s], kind)}, ${rir(s.rir)} igjen`;

/** Det viktigste som endret seg i en styrkeøkt, eller null. @param {Workout} w @param {Workout[]} before øktene før denne, eldst først @param {(id:string) => Info} info */
function strength(w, before, info) {
  /** @type {{rank:number, size:number, text:string}[]} */ const found = [];
  for (const e of w.exercises) {
    const x = info(e.id), name = x.name.toLowerCase(), sets = working(e.sets), H = times(before, e.id); if (!sets.length || !H.length) continue;
    const score = (/** @type {DoneSet} */ s) => (x.kind ? (s.kg ? 0 : s.reps) : epley(s.kg, s.reps)), best = (/** @type {DoneSet[]} */ l) => l.reduce((a, s) => (score(s) > score(a) ? s : a)), top = best(sets), v = score(top), old = H.map((h) => ({ date: h.date, set: best(h.sets) })), last = score(old[old.length - 1].set);
    const c = effort(sets, H[H.length - 1].sets);
    if (c?.clear) {
      const up = c.diff > 0, { now, before: was } = c.top, with_ = (/** @type {DoneSet} */ s, /** @type {boolean} */ full) => `${full ? setsText([s], x.kind) + ' med ' : s.reps === now.reps ? '' : s.reps + ' reps med '}${rir(s.rir)} igjen`;
      // Er beste sett også bedre, vises framgangen allerede i tallene.
      if (!up || v <= last * 1.01) found.push({ rank: up ? 0 : 2, size: Math.abs(c.diff), text: `${x.name} gikk ${up ? 'lettere' : 'tyngre'} enn sist: ${with_(now, true)}, mot ${with_(was, false)}.` });
    }
    if (!v) continue;
    const since = [...old].reverse().findIndex((h) => score(h.set) >= v * 0.995), text = setsText([top], x.kind);
    if (since < 0 && old.length >= 4) {
      // Bare når det bryter en stillstand. Ellers er det vanlig framgang, som er lett å se.
      const peak = old.reduce((a, h, i) => (score(h.set) >= score(old[a].set) * 0.995 && score(h.set) > score(old[a].set) ? i : a), 0);
      if (old.length - 1 - peak >= 3) found.push({ rank: 1, size: v / score(old[peak].set), text: `Ditt beste sett i ${name} hittil: ${text}.` });
    } else if (since >= 3) {
      const h = old[old.length - 1 - since];
      if (daysBetween(h.date, w.date) >= 42) found.push({ rank: 1, size: 1, text: `Ditt beste sett i ${name} siden ${longDate(h.date, w.date)}: ${text}.` });
    }
    // Nøyaktig fire økter uten framgang, så det sies én gang og ikke hver gang.
    const all = [...old.map((h) => ({ date: h.date, set: h.set })), { date: w.date, set: top }]; let peak = 0; all.forEach((h, i) => { if (score(h.set) > score(all[peak].set) * 1.005) peak = i; });
    if (all.length - 1 - peak === 4 && daysBetween(all[peak].date, w.date) >= 21 && v >= score(all[peak].set) * 0.9 && !(c && c.diff > 0)) found.push({ rank: 3, size: 1, text: `Ingen framgang i ${name} på fire økter. Beste er ${setsText([all[peak].set], x.kind)} fra ${longDate(all[peak].date, w.date)}.` });
  }
  return found.sort((a, b) => a.rank - b.rank || b.size - a.size)[0]?.text ?? null;
}
const COST = 20; // sekunder per km før bakker og varme er verdt å nevne
/** @param {Workout} w @param {NonNullable<ReturnType<typeof import('./form.js').runForm>>} form */
function run(w, form) {
  const l = form.look(w), five = (/** @type {number} */ n) => Math.round(n / 5) * 5, hot = l.warm >= 5, hilly = l.hills >= 5, known = typeof w.gm?.temp === 'number';
  // Intervaller gir høy puls og rolig snitt, så de kan ikke vurderes slik.
  const broken = w.laps?.some((x) => x[3]) || ['VO2MAX', 'ANAEROBIC_CAPACITY', 'SPEED'].includes(w.gm?.effect ?? '');
  if (l.off !== null && l.off > 2 && !broken) return `Pulsen var klart høyere enn vanlig for dette tempoet${known ? ', også når bakker og varme er regnet med' : ''}. Lite søvn, sykdom eller feil i pulsmålingen kan være grunnen.`;
  if (l.hills + l.warm < COST) return null;
  return `${hot && hilly ? 'Varmen og bakkene' : hot ? 'Varmen' : 'Bakkene'} kostet rundt ${five(l.hills + l.warm)} sekunder per km. På flat vei${hot ? ' i 15 grader' : ''} tilsvarer turen ${pace(l.even)} per km.`;
}
/** Én setning om økten, bare når den sier noe tallene ikke viser. Ellers null. @param {Workout} w @param {Workout[]} log sortert @param {(id:string) => Info} info @param {ReturnType<typeof import('./form.js').runForm>} form */
export function insight(w, log, info, form) {
  if (w.type === 'styrke') { const i = log.findIndex((x) => x.id === w.id); return strength(w, i < 0 ? log : log.slice(0, i), info); }
  return w.type === 'lop' && form && w.km && w.avgHr && !w.gm?.in && w.durationSec >= 600 && w.km >= 2 ? run(w, form) : null;
}

const LEG_SETS = 5, SMALL = ['tahev', 'tahevsitt', 'abduksjon', 'adduksjon'];
/** Er dette en tung beinøkt? Tåhev og hofteøvelser teller ikke, markløft gjør det. @param {{id:string, sets:number}[]} list @param {(id:string) => Info} info */
export const heavyLegs = (list, info) => list.reduce((a, e) => a + (!SMALL.includes(e.id) && (info(e.id).muscle === 'Bein' || /markløft/i.test(info(e.id).name)) ? e.sets : 0), 0) >= LEG_SETS;
/** @param {string} text */
export const legText = (text) => /bein|underkropp|knebøy|markløft|\blegs?\b/i.test(text);
/** Hard tur ut fra det som er skrevet. Tempo alene teller ikke når det også står rolig. @param {string} text */
export const hardRun = (text) => /intervall|terskel|fartlek|konkurranse|maraton|langtur|langkjøring|bakke|\bdrag\b|\bløp\s*test|\bhard|\bmaks|\d\s*[x×]\s*\d/i.test(text) || (/tempo/i.test(text) && !/rolig|lett|restitusjon/i.test(text));
/** Harde løpeturer med tung beinøkt dagen før, planlagt eller gjort. @param {Planned[]} plan @param {Workout[]} log @param {(p:Planned) => boolean} legs @param {(id:string) => Info} info @returns {Set<string>} */
export function clashes(plan, log, legs, info) {
  const days = new Set([...plan.filter((p) => p.type === 'styrke' && legs(p)).map((p) => p.date), ...log.filter((w) => w.type === 'styrke' && heavyLegs(w.exercises.map((e) => ({ id: e.id, sets: working(e.sets).length })), info)).map((w) => w.date)]);
  return new Set(plan.filter((p) => p.type === 'lop' && hardRun(`${p.name} ${p.detail ?? ''}`) && days.has(addDays(p.date, -1))).map((p) => p.id));
}
