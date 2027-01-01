// Det appen sier fra om: én setning etter økten, og kollisjoner i ukeplanen. Rene funksjoner, dekket av tests/insight.test.js.
import { addDays, daysBetween, longDate } from './dates.js';
import { epley, working } from './calc.js';
import { pace, setsText } from './format.js';
/** @typedef {import('./calc.js').Workout} Workout */
/** @typedef {import('./calc.js').DoneSet} DoneSet */
/** @typedef {import('./calc.js').Planned} Planned */
/** @typedef {{name:string, kind?:'body'|'time', muscle:string}} Info */

/** Kommentaren gjelder økten som nettopp er gjort. Etter to dager sier den ikke noe man kan bruke. @param {string} date @param {string} today */
export const current = (date, today) => { const n = daysBetween(date, today); return n >= 0 && n <= 2; };
const STALE = 84; // dager. Er det beste settet eldre, kan fire økter uten framgang like gjerne skyldes en pause
/** Øktene med øvelsen, eldst først. @param {Workout[]} log @param {string} id */
const times = (log, id) => log.flatMap((w) => { const sets = working(w.exercises.find((e) => e.id === id)?.sets ?? []); return sets.length ? [{ date: w.date, sets }] : []; });
/** Det viktigste som endret seg i en styrkeøkt, eller null. @param {Workout} w @param {Workout[]} before øktene før denne, eldst først @param {(id:string) => Info} info */
function strength(w, before, info) {
  /** @type {{rank:number, size:number, text:string}[]} */ const found = [];
  for (const e of w.exercises) {
    const x = info(e.id), name = x.name.toLowerCase(), sets = working(e.sets), H = times(before, e.id); if (!sets.length || !H.length) continue;
    const score = (/** @type {DoneSet} */ s) => (x.kind ? (s.kg ? 0 : s.reps) : epley(s.kg, s.reps)), best = (/** @type {DoneSet[]} */ l) => l.reduce((a, s) => (score(s) > score(a) ? s : a)), top = best(sets), v = score(top), old = H.map((h) => ({ date: h.date, set: best(h.sets) }));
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
    const ago = daysBetween(all[peak].date, w.date); if (all.length - 1 - peak === 4 && ago >= 21 && ago <= STALE && v >= score(all[peak].set) * 0.9) found.push({ rank: 2, size: 1, text: `Ingen framgang i ${name} på fire økter. Beste er ${setsText([all[peak].set], x.kind)} fra ${longDate(all[peak].date, w.date)}.` });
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
  if (usual >= 15 && now < usual * 0.4) return now < 1 ? 'etter fire uker uten løping' : `etter lite løping: ${Math.round(now)} km siste fire uker, mot rundt ${Math.round(usual)} til vanlig`;
  const mid = (/** @type {number[]} */ l) => [...l].sort((a, b) => a - b)[l.length >> 1], half = runs.filter((r) => r.ago <= HALF), loads = half.flatMap((r) => r.w.gm?.load ?? []);
  const hard = half.find((r) => r.ago === 1 && half.length >= 6 && (r.km >= mid(half.map((x) => x.km)) * 1.5 || (loads.length >= 6 && (r.w.gm?.load ?? 0) >= mid(loads) * 1.3)));
  return hard ? `dagen etter en ${hard.km >= mid(half.map((x) => x.km)) * 1.5 ? 'lang' : 'hard'} tur på ${Math.round(hard.km)} km` : null;
}
/** @param {Workout} w @param {Workout[]} log @param {NonNullable<ReturnType<typeof import('./form.js').runForm>>} form */
function run(w, log, form) {
  const l = form.look(w), five = (/** @type {number} */ n) => Math.round(n / 5) * 5, hot = l.warm >= 5, hilly = l.hills >= 5;
  if (l.hills + l.warm < COST) {
    // Bakker og varme er alt trukket fra i off. Høy puls nevnes bare når treningen viser hvorfor. Intervaller gir høy puls og rolig snitt, så de kan ikke vurderes slik.
    const broken = w.laps?.some((x) => x[3]) || ['VO2MAX', 'ANAEROBIC_CAPACITY', 'SPEED'].includes(w.gm?.effect ?? ''), why = l.off !== null && l.off > HIGH && !broken ? reason(w, log) : null;
    return why && `Høyere puls enn vanlig for tempoet, ${why}.`;
  }
  return `${hot && hilly ? 'Varmen og bakkene' : hot ? 'Varmen' : 'Bakkene'} kostet rundt ${five(l.hills + l.warm)} sekunder per km. På flat vei${hot ? ' i 15 grader' : ''} tilsvarer turen ${pace(l.even)} per km.`;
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
