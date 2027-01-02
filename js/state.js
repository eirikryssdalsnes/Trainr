// All tilstand og alle handlinger. Hver endring i en økt lagres med en gang.
import { addDays, addMonths, dateKey, daysInMonth, makeKey, moveTo, parts, weekStart } from './dates.js';
import { asTemplate, byTime, kmShown, upShown, ownNow, previous, trimPlan, working, topSet, sportOf } from './calc.js';
import { parse } from './format.js';
import { runForm } from './form.js';
import { capacityAt, estimates, fiveK } from './vo2.js';
import { PERIODS, spans, trusted } from './health.js';
import { clashes, current, heavyLegs, insight, legText } from './insight.js';
import { EXERCISES, exercise, mostlyLegs, oppositeGroup, useMine } from './data/program.js';
import { gather, join, kept, mark, pairOf, partnerOf, shift, tidy, turn } from './superset.js';
import { MUSCLE } from './data/muscles.js';
import { entry, fieldsOf, isCardio, sportIcon } from './data/sports.js';
import { lesson, turned, sportWord, swapped } from './place.js';
import { skiWord } from '../supabase/functions/garmin/map.js';
import * as db from './db.js';
import { ANDROID, INSTALLED, IOS } from './platform.js';

/** @typedef {import('./calc.js').Workout} Workout */
/** @typedef {import('./data/program.js').Template} Template */
/** kg og reps er tekst mens de skrives, null når de mangler. @typedef {{kg:number|string|null, reps:number|string|null, done:boolean, warm?:boolean, again?:boolean}} LiveSet again: settet er åpnet igjen for å rettes */
/** pair: likt tall på de to øvelsene i et supersett. @typedef {{id:string, sets:LiveSet[], pair?:number}} LiveExercise */
/** @typedef {{name:string, templateId:string|null, date:string, open:number, exercises:LiveExercise[], note?:string}} Base */
/** @typedef {Base & {start:number, restUntil:number, restMs?:number, min:boolean, lastAt?:number, asked?:number}} Session */
/** @typedef {Base & {editId:string|null, minutes:number|string, sel:[number,number]|null, dirty:boolean}} Draft */
/** km står i enheten idretten bruker. h: timer, når idretten deler tiden. sec: bare løpeturer. sport: idretten, med Garmins navn. picked: den er valgt her, og skal lagres. more: felt som er lagt til med et trykk. @typedef {{id:string|null, type:'lop'|'annet', date:string, name:string, sport:string, picked:boolean, km:string, h:string, min:string, sec:string, up:string, more:string[]}} Form */
/** @typedef {import('./calc.js').Planned} Planned */
/** @typedef {{title:string, yes:string, no:string, bad?:boolean, fn:()=>void}} Ask */

export const REST = 90; // sekunder, når øvelsen ikke har egen pausetid
export const LONG = 3 * 36e5; // da spør appen om økten er glemt
const today = dateKey();

export const S = {
  ready: false,
  /** @type {string|null} */ error: null,
  /** @type {Workout[]} */ all: [],
  /** @type {Workout[]} */ log: [],
  /** @type {Session|null} */ session: null,
  /** @type {Draft|null} */ draft: null,
  tab: 'idag', today, day: today, month: today.slice(0, 7),
  dev: 'styrke', /** Hvilken vei Statistikk bladde sist. */ devDir: 0,
  /** Hvilken vei det ble byttet mellom Måned og Uke sist. */ calDir: 0, /** Hvilken vei Resultat ble åpnet eller lukket sist. */ lookDir: 0,
  /** Alle øvelsene i Styrke, ikke bare de siste. */ allLifts: false, period: 91, runPeriod: 13, /** 0 er siste 12 måneder, 1 er året før. */ formYear: 0, allHistory: false,
  /** Alle økter. @type {{type:string, n:number}|null} */ list: null,
  /** Målingen som er åpnet fra Helse, og perioden som vises. @type {'steps'|'sleep_s'|'resting_hr'|'hrv'|'syk'|null} */ vital: null, vitalPeriod: 30,
  /** Dagene brukeren har meldt seg syk. Ligger bare på telefonen. @type {import('./illness.js').Sick|null} */ sick: null, /** Arket der man sier hvor syk man er. */ sickAsk: false,
  /** Natta som er åpnet i lista over søvn. @type {string|null} */ night: null,
  /** Hvilken vei kalenderen bladde sist. */ monthDir: 0,
  /** Øvelsen «Mer» er åpnet for. @type {number|null} */ more: null,
  /** Øvelsen som skal byttes ut. @type {number|null} */ swap: null,
  /** Supersettet som lages. a er den første øvelsen, null til den er valgt. @type {{a:number|null}|null} */ pair: null,
  /** Øvelsen som skal ha en ny øvelse i supersett. @type {number|null} */ pairPick: null,
  /** Settet som nettopp ble fullført, til bevegelsen. */ justDone: '',
  /** Det brukeren har valgt per øvelse: pausetid, vekt lagt inn utenom øktene (own), rekord (rec), eget navn og egne øvelser (make). Under «*» ligger det appen har lært om «i» og «på». Eldre notater kan ligge her, men vises ikke. @type {Record<string, {rest?:number, note?:string, own?:import('./calc.js').Own, rec?:{kg:number, reps:number, date:string}, word?:Record<string, string>} & import('./data/program.js').Mine>} */ settings: {},
  /** Siden for én øvelse. @type {string|null} */ page: null, /** Det øverst på siden. @type {'resultat'|'film'|'muskler'} */ look: 'film',
  /** Muskelen som er trykket på i øktdetaljene. @type {string|null} */ muscleOn: null,
  /** Økten som nettopp er fullført, mens musklene lyser opp. @type {string|null} */ lit: null,
  /** Muskelen som er valgt i Styrke, og som lista viser øvelsene for. @type {string|null} */ muscleWeek: null,
  /** Navnet som skrives inn. template: økten som lagres som fast økt. @type {{what:'workout'|'exercise'|'template'|'note', id:string, name:string}|null} */ rename: null,
  /** Egen øvelse som lages eller redigeres. role er det neste trykk på en muskel gir. @type {{id:string|null, name:string, kind:'kg'|'body'|'time', main:string[], help:string[], role:'main'|'help', dirty:boolean}|null} */ make: null,
  /** Siden med favorittøvelsene. */ lifts: false,
  /** Vekten som legges inn der. @type {{id:string, kg:number|string|null, reps:number|string|null}|null} */ own: null,
  /** Rekorden som legges inn på øvelsessiden. @type {{id:string, kg:number|string|null, reps:number|string|null, date:string}|null} */ rec: null,
  /** @type {Template[]} */ templates: [],
  /** Fast økt som redigeres. @type {{id:string|null, name:string, exercises:string[], plan:Record<string, {sets:number, reps:number}>, pairs:[string, string][], dirty:boolean}|null} */ tpl: null,
  /** Fra Garmin, via databasen. @type {{rows:import('./health.js').Day[], syncedAt:number|null, error:string|null, expires:string|null, brand?:string}|null} */ health: null,
  /** Klokka brukeren har valgt. @type {import('./watch/watch.js').Brand|null} */ brand: null,
  /** Klokka som er koblet til på denne telefonen. Nøkkelen ligger ikke her. @type {{brand:import('./watch/watch.js').Brand, v4:boolean, syncedAt:number|null, triedAt:number, error:string|null, expires:string|null}|null} */ link: null,
  /** Henter serveren fra Garmin for denne brukeren? null til det er sjekket. @type {boolean|null} */ server: null,
  /** Velkomsten i nettleseren, som ber nye åpne appen fra hjemskjermen. */ install: false,
  /** Introen. done er settene man har prøvd å fullføre. @type {{step:number, dir:number, kg:number, reps:number, done:string[], day:number, plan:number}|null} */ intro: null,
  /** Spørsmålet om klokke er lukket før. */ watchAsked: false,
  /** Spørsmålet om varsel når pausen er over, er åpent. */ pauseAsk: false,
  /** Om telefonen får hente været til løpeturene. null til det er besvart. @type {boolean|null} */ weather: null,
  /** @type {{view:'pick'|'guide'|'status'|'weather', brand:import('./watch/watch.js').Brand|null, step:number, dir?:number, busy:boolean, error:string, note?:string, config:{polar:string|null, whoop:string|null}|null}|null} */ watchUi: null,
  /** @type {string|null} */ detail: null,
  /** Da appen sist ble åpnet. */ opened: Date.now(),
  /** @type {Planned[]} */ plan: [],
  /** Mandagen i uka som vises i Kalender. null når måneden vises. @type {string|null} */ planWeek: null,
  /** Dagen det planlegges for. @type {string|null} */ planAdd: null,
  /** @type {Planned|null} */ planForm: null,
  /** Oversikten over hele økten er åpen. */ over: false,
  /** Settet vises mens pausen går. */ peek: false,
  /** Hvilken vei man gikk mellom øvelsene sist. */ exDir: 0,
  picking: false, query: '', muscle: 'Favoritter',
  /** Bare det Eirik har endret. Resten følger lista i program.js. @type {Record<string, boolean>} */ favorites: {},
  /** Lista over idretter er åpen over skjemaet. */ sporting: false,
  adding: false,
  /** Økten fra klokka som skal få øvelser. @type {string|null} */ addTo: null,
  /** @type {Form|null} */ form: null,
  /** @type {Ask|null} */ ask: null,
  /** @type {(import('./account.js').Profile & {id:string})|null} */ profile: null,
  /** @type {{view:'start'|'signup'|'login'|'profile', avatar:string, busy:boolean, error:string, copy:boolean}|null} */ account: null,
};

/** @type {() => void} */
let draw = () => {};
/** @param {() => void} fn */
export const onChange = (fn) => { draw = fn; };
export const redraw = () => draw();

/** @param {Promise<unknown>} p */
const guard = (p) => p.then(() => { if (S.error) { S.error = null; draw(); } }, () => { S.error = 'Kunne ikke lagre på telefonen'; draw(); });
const keep = (/** @type {'session'|'draft'} */ key) => guard(db.saveKv(key, S[key]));
const refreshLog = () => { S.log = S.all.filter((w) => !w.deletedAt).sort(byTime); };

/** Introen vises én gang per telefon. */
const firstIntro = () => ({ step: 0, dir: 0, kg: 60, reps: 8, done: [], day: 1, plan: 0 });
/** Fortsetter i nettleseren, og da kommer introen. */
export async function skipInstall() { db.saveKv('installSkipped', true).catch(() => {}); const seen = await db.getKv('introSeen').catch(() => true); S.install = false; if (!seen) S.intro = firstIntro(); draw(); }

export async function init() {
  try {
    const d = await db.load();
    S.all = d.workouts; S.session = d.session; S.draft = d.draft; S.favorites = d.favorites; S.profile = d.profile; S.templates = d.templates || []; S.health = d.health; S.sick = d.sick; S.settings = d.settings; useMine(S.settings); S.plan = d.plan; S.brand = d.brand; S.link = d.link; S.server = d.server; S.watchAsked = d.watchAsked; S.weather = d.weather; refreshLog(); checkForgotten();
    // Aldri midt i en økt, eller når man kommer tilbake fra Polar eller WHOOP.
    if (!S.session && !S.draft && !/[?&](code|error)=/.test(location.search)) {
      // Den som alt har brukt appen i nettleseren, slipper rett inn til øktene sine.
      const known = d.installSkipped || d.workouts.length || d.profile || d.templates || d.plan.length || await db.getKv('auth');
      if (!known && !INSTALLED && (IOS || ANDROID)) S.install = true; else if (!d.introSeen) S.intro = firstIntro();
    }
    navigator.storage?.persist?.().catch(() => {});
  } catch { S.error = 'Får ikke åpnet lagringen på telefonen'; }
  S.ready = true; draw();
}
/** Leser inn det synken har hentet. Pågående økt og kladd røres ikke. */
export async function reload() { const d = await db.load(); S.all = d.workouts; S.favorites = d.favorites; S.profile = d.profile; S.templates = d.templates || []; S.health = d.health; S.sick = d.sick; S.settings = d.settings; useMine(S.settings); S.plan = d.plan; S.brand = d.brand; S.link = d.link; S.server = d.server; S.watchAsked = d.watchAsked; S.weather = d.weather; refreshLog(); draw(); }
/** Kalles når appen vises igjen, så «i dag» stemmer etter midnatt. */
export function wake() {
  const t = dateKey(); S.opened = Date.now();
  if (t !== S.today) { if (S.day === S.today) { S.day = t; S.month = t.slice(0, 7); } S.today = t; }
  checkForgotten(); draw();
}

// ---------- hjelpere ----------
export const live = () => S.draft || (S.session && !S.session.min ? S.session : null);
/** Finner også slettede, til ikonet på gamle økter. @param {string|null|undefined} id */
export const templateById = (id) => S.templates.find((t) => t.id === id) || null;
export const activeTemplates = () => S.templates.filter((t) => !t.deleted);
/** @param {Template} t */
export const templateIcon = (t) => (mostlyLegs(t.exercises) ? 'bein' : t.icon || t.exercises[0] || 'overkropp');
/** @param {LiveSet} s */
export const validSet = (s) => { const kg = parse(s.kg), r = parse(s.reps); return kg !== null && kg <= 1500 && r !== null && r >= 1 && r <= 999 && Number.isInteger(r); };
/** @param {Base} b */
const clean = (b) => { const list = b.exercises.map((e) => ({ id: e.id, ...(e.pair ? { pair: e.pair } : {}), sets: e.sets.filter((s) => s.done && validSet(s)).map((s) => ({ kg: Number(parse(s.kg)), reps: Number(parse(s.reps)), ...(s.warm ? { warm: true } : {}) })) })).filter((e) => e.sets.length); tidy(list); return list; };

/** Sett og reps i en fast økt: det Eirik har valgt, ellers det øvelsen starter med. @param {{plan?:Template['plan']}} t @param {string} id */
export const planOf = (t, id) => t.plan?.[id] ?? { sets: exercise(id).sets, reps: exercise(id).reps };
/** Setter fylles ut fra forrige gang. Er øvelsen ny, er vekten tom. Er sett og reps valgt i den faste økten, gjelder de. @param {string} id @param {string} date @param {boolean} done @param {{sets:number, reps:number}} [plan] @returns {LiveExercise} */
function prepare(id, date, done, plan) {
  const x = exercise(id), p = previous(S.log, id, date), own = ownNow(p, S.settings[id]?.own, date);
  /** @type {LiveSet[]} */ const old = p ? p.sets.map((s) => ({ kg: s.kg, reps: s.reps, ...(s.warm ? { warm: true } : {}), done })) : [];
  const warm = old.filter((s) => s.warm), sets = working(old), n = plan ? plan.sets : Math.max(sets.length, x.sets);
  while (sets.length < n) { const l = sets[sets.length - 1]; sets.push(l ? { ...l } : { kg: x.kind ? 0 : null, reps: plan?.reps ?? x.reps, done: false }); }
  // Vekt lagt inn etter siste økt gjelder foran den.
  if (own) for (const s of sets) { s.kg = own.kg; s.reps = own.reps; }
  if (plan && !done) for (const s of sets) s.reps = plan.reps;
  return { id, sets: [...warm, ...sets.slice(0, n)] };
}
/** @param {string} id */
export const restOf = (id) => S.settings[id]?.rest ?? REST;
const openPicker = () => { S.picking = true; S.swap = null; S.pairPick = null; S.query = ''; S.muscle = S.lifts ? 'Alle' : 'Favoritter'; };
/** @param {string} id */
export const isFavorite = (id) => S.favorites[id] ?? !!exercise(id).favorite;
/** @param {string} id */
export function toggleFavorite(id) { S.favorites[id] = !isFavorite(id); guard(db.saveDoc('favorites', { marks: S.favorites })); draw(); }

/** Det brukeren tar nå i en øvelse: lagt inn for hånd, eller tyngste sett i siste økt. @param {string} id @returns {{kg:number, reps:number, date:string, own:boolean}|null} */
export function currentOf(id) {
  const p = previous(S.log, id, S.today), own = ownNow(p, S.settings[id]?.own); if (own) return { ...own, own: true };
  const s = p && topSet(p.sets); return s ? { kg: s.kg, reps: s.reps, date: p.date, own: false } : null;
}
/** @param {string} id */
export function openOwn(id) { const c = currentOf(id), x = exercise(id); set({ own: { id, kg: c ? c.kg : x.kind ? 0 : null, reps: c ? c.reps : x.reps } }); }
/** @param {'kg'|'reps'} field @param {number|string} v */
export const setOwn = (field, v) => { if (S.own) { S.own[field] = v; draw(); } };
/** @param {'kg'|'reps'} field @param {number} dir */
export const stepOwn = (field, dir) => { if (S.own) setOwn(field, stepped(S.own.id, field, S.own[field], dir)); };
export function saveOwn() {
  const o = S.own; if (!o || !validSet({ kg: o.kg, reps: o.reps, done: false })) return;
  S.settings[o.id] = { ...S.settings[o.id], own: { kg: Number(parse(o.kg)), reps: Number(parse(o.reps)), date: dateKey(), at: Date.now() } };
  S.own = null; saveSettings();
}
/** @param {string} id */
export function openRecord(id) { const r = S.settings[id]?.rec, c = currentOf(id), x = exercise(id); set({ rec: { id, kg: r ? r.kg : c ? c.kg : x.kind ? 0 : null, reps: r ? r.reps : x.kind ? c?.reps ?? x.reps : 1, date: r?.date ?? S.today } }); }
/** @param {'kg'|'reps'|'date'} field @param {number|string} v */
export const setRecord = (field, v) => { if (!S.rec || (field === 'date' && (!v || String(v) > S.today))) return; S.rec = { ...S.rec, [field]: v }; draw(); };
/** @param {'kg'|'reps'} field @param {number} dir */
export const stepRecord = (field, dir) => { if (S.rec) setRecord(field, stepped(S.rec.id, field, S.rec[field], dir) ?? 0); };
export function saveRecord() {
  const o = S.rec; if (!o || !validSet({ kg: o.kg, reps: o.reps, done: false })) return;
  S.settings[o.id] = { ...S.settings[o.id], rec: { kg: Number(parse(o.kg)), reps: Number(parse(o.reps)), date: o.date } };
  S.rec = null; saveSettings();
}
export const dropRecord = () => { const id = S.rec?.id; if (id) set({ ask: { title: 'Slette rekorden?', yes: 'Slett', no: 'Behold', bad: true, fn: () => { const { rec, ...rest } = S.settings[id] ?? {}; S.settings[id] = rest; S.rec = null; saveSettings(); } } }); };
export const dropFavorite = () => { const o = S.own; S.own = null; if (o) toggleFavorite(o.id); };

// ---------- egne navn og egne øvelser ----------
function saveSettings() { useMine(S.settings); guard(db.saveDoc('settings', { map: S.settings })); draw(); }
/** Er navnet slik klokka skrev det? @param {Workout} w */
const fromWatch = (w) => w.source !== 'manual' && w.raw === undefined;
/** «Langrenn» eller «Skøyteski» når klokka sier at det er det. @param {Workout} w @returns {string|null} */
const skiOf = (w) => (w.type === 'annet' ? skiWord(w.pick ?? w.sport) : null);
/** Navnet på idretten, slik det står i lista. @param {Workout} w */
const sportLabel = (w) => { if (w.type === 'lop') return entry('lop')[1]; const t = sportOf(w), k = sportIcon(t); return k !== 'klokke' ? entry(k)[1] : sportWord(t) ?? entry(isCardio(k, t) ? 'kondisjon' : 'klokke')[1]; };
/** Navnet fra klokka slik appen viser det. Har brukeren valgt en annen idrett, følger navnet med. @param {Workout} w @param {string} raw */
const shownName = (w, raw) => (w.pick && !/^other/.test(w.pick) ? swapped(raw, sportLabel(w), S.settings['*']?.word) : turned(raw, S.settings['*']?.word, skiOf(w)));
/** Navnet økten vises med. «Asker Tennis» fra klokka blir «Tennis i Asker». @param {Workout} w */
export const titleOf = (w) => (fromWatch(w) ? shownName(w, w.name) : w.name);
/** Nytt navn på en økt. Navnet fra klokka tas vare på, og kommer tilbake når feltet tømmes. Retter brukeren «i» til «på», gjelder det alle økter fra stedet. @param {Workout|undefined} old @param {string} text @param {string} empty @returns {{name:string, raw?:string}} */
function named(old, text, empty) {
  const name = text.trim(); if (!old || old.source === 'manual') return { name: name || empty };
  if (titleOf(old) === name) return { name: old.name, raw: old.raw };
  const raw = old.raw ?? old.name, l = lesson(raw, name, skiOf(old)); if (!name) return { name: raw, raw: undefined };
  if (l) { S.settings['*'] = { ...S.settings['*'], word: { ...S.settings['*']?.word, [l.place]: l.word } }; saveSettings(); }
  return shownName(old, raw) === name ? { name: raw, raw: undefined } : { name, raw };
}
/** @param {'workout'|'exercise'|'note'} what @param {string} id */
export function openRename(what, id) { if (what === 'note') return set({ rename: { what, id, name: S.log.find((x) => x.id === id)?.note ?? '' } }); const w = what === 'workout' && S.log.find((x) => x.id === id); set({ rename: { what, id, name: w ? titleOf(w) : exercise(id).name } }); }
export function saveRename() {
  const n = S.rename; if (!n) return; S.rename = null;
  if (n.what === 'exercise') {
    // Tomt felt eller appens eget navn: da gjelder det igjen.
    const { name: _, ...rest } = S.settings[n.id] ?? {}, name = n.name.trim(); S.settings[n.id] = !name || name === EXERCISES[n.id]?.name ? rest : { ...rest, name };
    return saveSettings();
  }
  const old = S.log.find((x) => x.id === n.id); if (!old) return draw();
  if (n.what === 'template') return keepAsTemplate(old, n.name.trim());
  if (n.what === 'note') { const note = n.name.trim() || undefined; if (note === old.note) return draw(); const w = make({ ...old, note }, old.id); S.all = S.all.filter((x) => x.id !== w.id).concat(w); refreshLog(); guard(db.saveWorkout(w)); return draw(); }
  // Nytt navn skal ikke bytte idrett på gamle økter som mangler den.
  const v = named(old, n.name, old.name), sport = old.type === 'annet' && old.source === 'manual' && !old.sport ? { sport: entry(sportIcon(sportOf(old)))[2] } : {}; if (v.name === old.name && v.raw === old.raw) return draw();
  const w = make({ ...old, ...v, ...sport }, old.id); S.all = S.all.filter((x) => x.id !== w.id).concat(w); refreshLog(); guard(db.saveWorkout(w)); draw();
}
/** Kan økten lagres som fast økt? Ikke når den alt er startet fra en. @param {Workout} w */
export const canKeep = (w) => w.type === 'styrke' && w.exercises.length > 0 && !activeTemplates().some((t) => t.id === w.templateId);
/** Spør om navnet. En tom økt heter bare «Styrke», så da foreslås noe ut fra øvelsene. @param {string} id */
export function openKeep(id) {
  const w = S.log.find((x) => x.id === id); if (!w || !canKeep(w)) return;
  const ids = w.exercises.map((e) => e.id), legs = ids.filter((x) => exercise(x).muscle === 'Bein').length;
  set({ rename: { what: 'template', id, name: w.name !== 'Styrke' ? titleOf(w).slice(0, 30) : mostlyLegs(ids) ? 'Bein' : legs ? 'Hele kroppen' : 'Overkropp' } });
}
/** Lagrer den, knytter økten til den og viser den i Trening. @param {Workout} old @param {string} name */
function keepAsTemplate(old, name) {
  if (!name || !canKeep(old)) return draw();
  const id = crypto.randomUUID(), w = make({ ...old, templateId: id }, old.id); S.all = S.all.filter((x) => x.id !== w.id).concat(w); refreshLog(); guard(db.saveWorkout(w));
  S.detail = null; S.list = null; S.tab = 'trening'; storeTemplates([...S.templates, { id, name, ...asTemplate(old.exercises) }]);
}
/** @param {string|null} id @param {string} [name] */
export function openMake(id, name = '') {
  const m = id ? S.settings[id]?.make : null; if (id && !m) return;
  set({ make: { id, name: m ? m.name : name.trim().slice(0, 40), kind: m?.kind ?? 'kg', main: [...(m?.main ?? [])], help: [...(m?.help ?? [])], role: 'main', dirty: false } });
}
/** @param {(m: NonNullable<typeof S.make>) => void} fn */
export const editMake = (fn) => { if (S.make) { fn(S.make); S.make.dirty = true; draw(); } };
/** Første trykk velger muskelen, neste tar den bort. @param {string} k */
export const makeMuscle = (k) => editMake((m) => {
  if (!MUSCLE[k]) return;
  const had = m[m.role].includes(k); m.main = m.main.filter((x) => x !== k); m.help = m.help.filter((x) => x !== k); if (!had) m[m.role].push(k);
});
export const validMake = () => !!S.make && !!S.make.name.trim() && S.make.main.length > 0;
/** Er øvelsen logget, kan ikke kg bli til sekunder. */
export const lockedKind = () => !!S.make?.id && [...S.log, ...(S.session ? [S.session] : []), ...(S.draft ? [S.draft] : [])].some((w) => w.exercises.some((e) => e.id === S.make?.id));
export const closeMake = () => (S.make?.dirty ? set({ ask: { title: 'Forkaste endringene?', yes: 'Forkast', no: 'Fortsett å redigere', bad: true, fn: () => { S.make = null; } } }) : set({ make: null }));
export function saveMake() {
  const m = S.make; if (!m || !validMake()) return;
  const id = m.id ?? `egen-${crypto.randomUUID().slice(0, 8)}`; S.make = null;
  S.settings[id] = { ...S.settings[id], make: { name: m.name.trim(), ...(m.kind === 'kg' ? {} : { kind: m.kind }), main: m.main, help: m.help } }; saveSettings();
  // Lages den mens man velger øvelse, er den også valgt.
  if (!m.id && S.picking) pickExercise(id);
}
export const deleteMake = () => { const id = S.make?.id; if (id) set({ ask: { title: `Slette ${exercise(id).name}?`, yes: 'Slett', no: 'Behold', bad: true, fn: () => { const o = S.settings[id]; S.make = null; S.page = null; if (o?.make) S.settings[id] = { ...o, make: { ...o.make, gone: true } }; saveSettings(); } } }); };

// ---------- navigasjon ----------
/** @param {string} tab */
export const go = (tab) => { S.tab = tab; S.monthDir = 0; S.devDir = 0; S.calDir = 0; draw(); };
/** Måneden med den siste dagen det kan planlegges for. Måned og Uke går like langt fram. */
export const lastMonth = () => addDays(weekStart(S.today), 7 * PLAN_AHEAD + 6).slice(0, 7);
/** @param {number} n */
export function moveMonth(n) {
  const m = addMonths(S.month, n), now = S.today.slice(0, 7);
  if (m > lastMonth()) return;
  S.monthDir = n;
  const { y, m: mm } = parts(m + '-01');
  S.month = m; S.day = m === now ? S.today : makeKey(y, mm, m > now ? 1 : daysInMonth(y, mm)); draw();
}
/** @param {Partial<typeof S>} v */
export const set = (v) => { Object.assign(S, v); draw(); };

// ---------- pågående økt ----------
/** @param {string|null} templateId */
export function begin(templateId) {
  if (S.session) return set({ ask: { title: 'Du har allerede en økt i gang', yes: 'Åpne økten', no: 'Lukk', fn: () => expand() } });
  const t = templateById(templateId);
  set({ ask: { title: t ? `Starte ${t.name}?` : 'Starte en økt?', yes: 'Start økten', no: 'Avbryt', fn: () => start(t) } });
}
/** @param {import('./data/program.js').Template|null} t */
function start(t) {
  const now = Date.now(), date = dateKey(now);
  S.today = date;
  S.session = { name: t ? t.name : 'Styrke', templateId: t ? t.id : null, date, start: now, open: 0, restUntil: 0, min: false, asked: now, exercises: t ? mark(t.exercises.map((id) => prepare(id, date, false, t.plan?.[id])), t.pairs) : [] };
  S.detail = null; S.list = null; S.over = false; S.peek = false;
  if (t) S.picking = false; else openPicker();
  keep('session'); draw();
}
export function expand() { if (!S.session) return; S.session.min = false; S.detail = null; S.peek = false; S.exDir = 0; keep('session'); draw(); }
export function minimize() { if (!S.session) return; S.session.min = true; S.picking = false; S.over = false; keep('session'); draw(); }
export function skipRest() { if (!S.session) return; S.session.restUntil = 0; S.peek = false; S.exDir = 0; keep('session'); draw(); }
/** Lengre pause denne gangen. @param {number} ms */
export function moreRest(ms) { const s = S.session; if (!s || s.restUntil <= Date.now()) return; s.restUntil += ms; s.restMs = (s.restMs || REST * 1000) + ms; keep('session'); draw(); }
/** Øvelsen som vises i økten: den som er valgt, ellers den første som ikke er ferdig. @param {Session} s */
export function shownExercise(s) {
  if (s.exercises[s.open]) return s.open;
  const i = s.exercises.findIndex((e) => e.sets.some((q) => !q.done));
  return i < 0 ? s.exercises.length - 1 : i;
}
/** Neste øvelse med noe igjen, regnet fra den som vises, eller -1. I et supersett er det den andre øvelsen. @param {Session} s @param {number} i */
export function nextExercise(s, i) { const n = s.exercises.length, p = partnerOf(s.exercises, i); if (p >= 0 && s.exercises[p].sets.some((q) => !q.done)) return p; for (let k = 1; k < n; k++) { const j = (i + k) % n; if (s.exercises[j].sets.some((q) => !q.done)) return j; } return -1; }
/** Ett sveip mellom øvelsene. @param {number} n */
export const stepExercise = (n) => { const s = S.session, to = s ? shownExercise(s) + n : -1; if (s?.exercises[to]) goExercise(to); };
/** Går til en øvelse i økten. @param {number} i */
export const goExercise = (i) => { const s = S.session; S.over = false; S.peek = true; S.exDir = s ? Math.sign(i - shownExercise(s)) : 0; edit((b) => { b.open = i; }, true); };

// ---------- etterregistrering og redigering ----------
/** @param {string|null} templateId */
export function addStrength(templateId) {
  const t = templateById(templateId);
  S.draft = { editId: null, name: t ? t.name : 'Styrke', templateId: t ? t.id : null, date: S.day, minutes: 60, open: 0, sel: null, dirty: true, exercises: t ? mark(t.exercises.map((id) => prepare(id, S.day, true, t.plan?.[id])), t.pairs) : [] };
  S.adding = false;
  if (t) S.picking = false; else openPicker();
  keep('draft'); draw();
}
/** Øvelser på en økt som alt finnes, som en styrkeøkt fra klokka. Har man faste økter, kan en av dem velges. @param {string} id */
export const openFill = (id) => (activeTemplates().length ? set({ adding: true, addTo: id }) : fillWorkout(id, null));
/** @param {string} id @param {string|null} templateId */
export function fillWorkout(id, templateId) {
  const t = templateById(templateId); S.adding = false; S.addTo = null; S.form = null;
  editStrength(id); const d = S.draft; if (!d) return draw();
  if (t) { d.name = t.name; d.templateId = t.id; d.dirty = true; d.exercises = mark(t.exercises.map((x) => prepare(x, d.date, true, t.plan?.[x])), t.pairs); } else openPicker();
  keep('draft'); draw();
}
/** Lista blir liggende under, så krysset går tilbake til den. @param {string} icon */
export function addCardio(icon) {
  const run = icon === 'lop';
  set({ form: { id: null, type: run ? 'lop' : 'annet', date: S.day, name: plainName(icon), sport: entry(icon)[2], picked: true, km: '', h: '', min: '', sec: '', up: '', more: [] } });
}
/** @param {string} id */
export function editWorkout(id) {
  const w = S.log.find((x) => x.id === id);
  if (!w) return;
  if (w.type !== 'styrke') {
    /** @type {Form} */ const f = { id, type: w.type, date: w.date, name: titleOf(w), sport: sportOf(w), picked: false, km: '', h: '', min: '', sec: '', up: '', more: [] };
    f.km = kmText(f); f.up = upText(f); if (f.km) f.more.push('km');
    if (f.up) f.more.push('up');
    if (w.type === 'lop') { f.min = String(Math.floor(w.durationSec / 60)); f.sec = String(Math.round(w.durationSec) % 60).padStart(2, '0'); } else setTime(f, Math.max(1, Math.round(w.durationSec / 60)));
    return set({ form: f });
  }
  editStrength(id);
}
/** @param {string} id */
function editStrength(id) {
  const w = S.log.find((x) => x.id === id); if (!w) return; const minutes = Math.max(1, Math.round(w.durationSec / 60));
  S.draft = { editId: id, name: titleOf(w), templateId: w.templateId, date: w.date, minutes, note: w.note, open: 0, sel: null, dirty: false, exercises: w.exercises.map((e) => ({ id: e.id, ...(e.pair ? { pair: e.pair } : {}), sets: e.sets.map((s) => ({ ...s, done: true })) })) };
  S.picking = false; keep('draft'); draw();
}

// ---------- endringer i åpen økt ----------
/** @param {(b: Session|Draft) => void} fn @param {boolean} [quiet] endrer bare visningen */
function edit(fn, quiet) {
  const b = live(); if (!b) return;
  S.justDone = '';
  fn(b); tidy(b.exercises);
  if (S.draft) { if (!quiet) S.draft.dirty = true; keep('draft'); } else keep('session');
  draw();
}
/** Avslutter settet som redigeres. Vekten fylles inn i tomme sett under. @param {Draft} d */
function settle(d) {
  if (!d.sel) return;
  const [i, j] = d.sel, sets = d.exercises[i]?.sets, s = sets?.[j]; d.sel = null;
  if (!s) return;
  s.done = validSet(s);
  if (!s.done) return;
  s.kg = parse(s.kg); s.reps = parse(s.reps);
  for (const q of sets.slice(j + 1)) if (parse(q.kg) === null && !q.warm === !s.warm) { q.kg = s.kg; q.done = validSet(q); }
}
/** @param {number} i */
export const toggleExercise = (i) => edit((b) => { if (S.draft) settle(S.draft); b.open = b.open === i ? -1 : i; }, true);

/** @param {'kg'|'reps'} field @param {number} i @param {number} j @param {number|string} v */
export const setValue = (field, i, j, v) => edit((b) => {
  const sets = b.exercises[i].sets;
  sets[j][field] = v;
  // Ny vekt følger med til de neste ufullførte settene. Reps gjør ikke det.
  if (b === S.session && field === 'kg') for (const q of sets.slice(j + 1)) if (!q.done && !q.warm === !sets[j].warm) q.kg = v;
});
/** Ett trykk på pluss eller minus. @param {string} id @param {'kg'|'reps'} field @param {number|string|null} v @param {number} dir */
function stepped(id, field, v, dir) {
  const x = exercise(id), cur = parse(v);
  if (field === 'reps') return Math.max(1, Math.round(cur ?? 0) + dir * (x.kind === 'time' ? 5 : 1));
  return cur === null ? (dir > 0 ? x.first : 0) : Math.max(0, Math.round((cur + dir * x.step) * 100) / 100);
}
/** @param {'kg'|'reps'} field @param {number} i @param {number} j @param {number} dir */
export function stepValue(field, i, j, dir) {
  const b = live(); if (!b) return;
  setValue(field, i, j, stepped(b.exercises[i].id, field, b.exercises[i].sets[j][field], dir));
}
/** Pausen etter øvelsen. I et supersett gjelder den lengste av de to. @param {LiveExercise[]} list @param {number} i */
export const pauseOf = (list, i) => { const k = partnerOf(list, i); return Math.max(restOf(list[i].id), k < 0 ? 0 : restOf(list[k].id)); };
let lastDone = 0;
/** @param {number} i @param {number} j */
export function completeSet(i, j) {
  const b = live(); if (!b || !validSet(b.exercises[i].sets[j])) return;
  if (S.draft) return edit(() => settle(/** @type {Draft} */ (S.draft)), true);
  if (Date.now() - lastDone < 400) return; // dobbelttrykk skal ikke fullføre to sett
  lastDone = Date.now();
  edit(() => {
    const n = /** @type {Session} */ (b), s = n.exercises[i].sets[j];
    s.kg = parse(s.kg); s.reps = parse(s.reps); s.done = true;
    const again = s.again, all = n.exercises.every((e) => e.sets.every((q) => q.done)), t = turn(n.exercises, i, j, again), ms = all || t?.rest === false ? 0 : pauseOf(n.exercises, i) * 1000; delete s.again;
    // Et sett som bare ble rettet, starter ikke pausen på nytt. Etter det siste settet er det ingen pause.
    if (!again || all) { n.restMs = ms; n.restUntil = ms ? Date.now() + ms : 0; }
    n.lastAt = Date.now(); S.justDone = `${i}:${j}`; S.peek = false; S.exDir = t && !t.rest ? Math.sign(t.to - i) : 0;
    if (t) n.open = t.to;
    else if (n.exercises[i].sets.every((q) => q.done)) n.open = n.exercises.findIndex((e) => e.sets.some((q) => !q.done));
  });
}
/** @param {number} i @param {number} j */
export function tapSet(i, j) {
  if (S.draft) return edit(() => { const d = /** @type {Draft} */ (S.draft); settle(d); d.sel = [i, j]; }, true);
  if (Date.now() - lastDone < 400) return;
  if (S.session?.exercises[i].sets[j].done) edit((b) => { const s = b.exercises[i].sets[j]; s.done = false; s.again = true; });
}
/** @param {number} i */
export const addSet = (i) => edit((b) => {
  if (S.draft) settle(S.draft);
  const sets = b.exercises[i].sets, l = sets[sets.length - 1];
  sets.push({ kg: l.warm ? null : parse(l.kg), reps: parse(l.reps) ?? exercise(b.exercises[i].id).reps, done: !!S.draft && !l.warm && validSet(l) });
  if (S.draft) S.draft.sel = [i, sets.length - 1];
});
/** @param {number} i */
export function removeSet(i) {
  const b = live(); if (!b) return;
  const sets = b.exercises[i].sets;
  const fn = () => edit((n) => {
    if (S.draft) S.draft.sel = null;
    if (sets.length > 1) sets.pop(); else { n.exercises.splice(i, 1); n.open = -1; }
  });
  // Et fullført sett skal ikke forsvinne ved et feiltrykk midt i økten.
  if (!S.draft && sets[sets.length - 1].done) return set({ ask: { title: 'Fjerne et fullført sett?', yes: 'Fjern', no: 'Behold', bad: true, fn } });
  fn();
}
/** @param {string} id */
export const pickExercise = (id) => (S.lifts ? toggleFavorite(id) : S.tpl ? editTemplate((t) => { t.exercises.push(id); S.picking = false; }) : edit((b) => {
  if (S.draft) settle(S.draft);
  if (S.pairPick !== null) {
    b.exercises.push(prepare(id, b.date, false)); const i = S.pairPick; join(b.exercises, i, b.exercises.length - 1); b.open = i; S.pairPick = null; S.picking = false; return;
  }
  if (S.swap !== null) {
    // Er noe alt gjort, beholdes det, og den nye øvelsen kommer rett etter.
    const i = S.swap, old = b.exercises[i], done = S.draft ? [] : old.sets.filter((s) => s.done), x = prepare(id, b.date, !!S.draft);
    // Den nye tar over plassen i et supersett.
    const last = partnerOf(b.exercises, i) === i - 1; if (old.pair) x.pair = old.pair; delete old.pair;
    if (done.length) { old.sets = done; const at = x.pair && last ? i : i + 1; b.exercises.splice(at, 0, x); b.open = at; } else { b.exercises[i] = x; b.open = i; }
    S.swap = null; S.picking = false; return;
  }
  b.exercises.push(prepare(id, b.date, !!S.draft)); b.open = b.exercises.length - 1; S.picking = false;
}));
export const showPicker = () => { S.over = false; openPicker(); draw(); };
// ---------- «Mer» på en øvelse ----------
/** @param {number|null} i */
export const showMore = (i) => { S.more = i; draw(); };
/** Åpner lista på samme muskelgruppe. */
export const swapExercise = () => { const i = S.more, id = live()?.exercises[i ?? -1]?.id; S.more = null; openPicker(); S.swap = i; if (id) S.muscle = exercise(id).muscle || 'Alle'; draw(); };
/** @param {number} dir */
export const moveExercise = (dir) => edit((b) => {
  const i = S.more, list = i === null ? null : shift(b.exercises, i, dir); if (i === null || !list) return;
  if (S.draft) settle(S.draft);
  const open = b.exercises[b.open], e = b.exercises[i]; b.exercises = list; b.open = open ? list.indexOf(open) : -1; S.more = list.indexOf(e);
});
// ---------- supersett ----------
/** Øvelsene som kan bli med i et supersett: de som står alene, og i en økt har sett igjen. */
export const freeToPair = () => {
  if (S.tpl) { const t = S.tpl; return t.exercises.flatMap((id, i) => (pairOf(t.pairs, id) || t.exercises.indexOf(id) !== i ? [] : [i])); }
  const l = S.session?.exercises ?? []; return l.flatMap((e, i) => (partnerOf(l, i) < 0 && e.sets.some((s) => !s.done) ? [i] : []));
};
/** Fra «Mer» er den første øvelsen gitt. Er det ingen andre å velge i økten, åpnes øvelseslista. */
export function openPair() { const a = S.tpl ? null : S.more; S.more = null; S.pair = { a }; if (a !== null && freeToPair().length < 2) return pairFromList(); draw(); }
export function pairFromList() { const i = S.pair?.a ?? null, id = S.session?.exercises[i ?? -1]?.id; S.pair = null; if (!id) return draw(); openPicker(); S.pairPick = i; S.muscle = oppositeGroup(id); draw(); }
/** @param {number} k */
export function pickPair(k) {
  const p = S.pair; if (!p) return; const i = p.a;
  if (i === null || i === k) return set({ pair: { a: i === k ? null : k } });
  S.pair = null;
  if (S.tpl) return editTemplate((t) => { const [a, b] = i < k ? [i, k] : [k, i]; t.pairs.push([t.exercises[a], t.exercises[b]]); t.exercises = gather(t.exercises, t.pairs); });
  edit((b) => { const e = b.exercises[i]; join(b.exercises, i, k); b.open = b.exercises.indexOf(e); });
}
/** Øvelsene blir stående, men gjøres hver for seg. */
export const unpair = () => edit((b) => { const e = b.exercises[S.more ?? -1]; if (e) delete e.pair; S.more = null; });
/** @param {string} id */
export const unpairTemplate = (id) => editTemplate((t) => { t.pairs = t.pairs.filter((p) => !p.includes(id)); });
/** Halve vekten av første arbeidssett, rundet til vektsteget. */
export const addWarmup = () => edit((b) => {
  const i = S.more; if (i === null) return;
  if (S.draft) settle(S.draft);
  const e = b.exercises[i], x = exercise(e.id), n = e.sets.filter((s) => s.warm).length, kg = parse(working(e.sets)[0]?.kg);
  const w = x.kind ? 0 : kg === null ? null : Math.max(x.first && kg >= x.first ? x.first : 0, Math.round(kg / 2 / x.step) * x.step);
  e.sets.splice(n, 0, { kg: w, reps: x.reps, done: false, warm: true }); e.sets[n].done = !!S.draft && validSet(e.sets[n]);
  b.open = i; S.more = null;
});
export const dropWarmup = () => edit((b) => { const e = b.exercises[S.more ?? -1]; if (!e) return; if (S.draft) S.draft.sel = null; const n = e.sets.filter((s) => s.warm).length; if (n && e.sets.length > 1) e.sets.splice(n - 1, 1); S.more = null; });
export function dropWhole() {
  const i = S.more, b = live(); if (i === null || !b) return; S.more = null;
  const fn = () => edit((n) => { if (S.draft) S.draft.sel = null; n.exercises.splice(i, 1); n.open = -1; });
  if (!b.exercises[i].sets.some((s) => s.done)) return fn();
  set({ ask: { title: `Fjerne ${exercise(b.exercises[i].id).name}?`, yes: 'Fjern', no: 'Behold', bad: true, fn } });
}
/** @param {{rest?:number}} v */
function setting(v) { const id = live()?.exercises[S.more ?? -1]?.id; if (!id) return; S.settings[id] = { ...S.settings[id], ...v }; saveSettings(); }
/** I et supersett får begge øvelsene samme pause. @param {number} dir */
export const stepRest = (dir) => {
  const l = live()?.exercises, i = S.more; if (!l || i === null || !l[i]) return;
  const rest = Math.min(600, Math.max(0, pauseOf(l, i) + dir * 15)), other = l[partnerOf(l, i)]; if (other) S.settings[other.id] = { ...S.settings[other.id], rest };
  setting({ rest });
};

/** @param {'name'|'date'} field @param {string} v */
export const setDraft = (field, v) => { const d = S.draft; if (d && d[field] !== v && (field === 'name' || validDate(v))) edit(() => { d[field] = v; }); };
/** @param {string} v */
const validDate = (v) => /^\d{4}-\d\d-\d\d$/.test(v) && v <= S.today;
/** @param {number|string} v */
export const setMinutes = (v) => edit(() => { if (S.draft) S.draft.minutes = v; });

// ---------- fullfør, lagre, slett ----------
/** Når musklene har lyst opp, tegnes figuren som vanlig igjen. */ const LIT = 3200;
/** @param {Workout} w @param {'session'|'draft'} [clear] */
function store(w, clear) {
  S.all = S.all.filter((x) => x.id !== w.id).concat(w); refreshLog();
  if (clear) S[clear] = null;
  S.form = null; S.adding = false; S.picking = false; S.more = null; S.over = false; S.page = null; S.muscleOn = null; S.detail = w.id; if (S.planWeek) S.planWeek = weekStart(w.date); S.monthDir = 0; S.calDir = 0; S.tab = 'kalender'; S.day = w.date; S.month = w.date.slice(0, 7);
  S.lit = clear === 'session' ? w.id : null; if (S.lit) setTimeout(() => { if (S.lit === w.id) set({ lit: null }); }, LIT);
  guard(db.saveWorkout(w, clear)); draw();
}
/** @param {Partial<Workout> & Pick<Workout,'date'|'durationSec'|'type'|'name'>} v @param {string|null} [id] @returns {Workout} */
function make(v, id) {
  const old = id ? S.all.find((x) => x.id === id) : null, now = Date.now();
  return { id: id || crypto.randomUUID(), start: null, templateId: null, km: null, exercises: [], source: 'manual', garminActivityId: null, createdAt: now, ...old, ...v, updatedAt: now };
}
/** Ny dato på en økt med klokkeslett: klokkeslettet beholdes. @param {Workout|undefined} old @param {string} date */
const moved = (old, date) => (old?.start && old.date !== date ? { start: moveTo(old.start, date) } : {});
export function discard() {
  const d = !!S.draft;
  set({ ask: { title: d ? 'Forkaste endringene?' : 'Forkaste økten?', yes: 'Forkast', no: d ? 'Fortsett å redigere' : 'Fortsett å trene', bad: true, fn: () => { S[d ? 'draft' : 'session'] = null; S.picking = false; S.over = false; keep(d ? 'draft' : 'session'); draw(); } } });
}
export function closeDraft() { if (S.draft?.dirty) return discard(); S.draft = null; keep('draft'); draw(); }
/** Er økten glemt, regnes den som ferdig ved siste sett. */
function checkForgotten() {
  const n = S.session, now = Date.now();
  if (!n || S.ask || S.draft || now - Math.max(n.start, n.asked ?? 0) < LONG) return;
  n.asked = now; keep('session');
  const h = Math.floor((now - n.start) / 36e5);
  S.ask = { title: `Økten har vart i ${h} timer`, yes: 'Avslutt økten', no: 'Fortsett å trene', fn: () => { n.min = false; finish(n.lastAt ? n.lastAt + 60000 : now); } };
}
/** Uten en gyldig varighet kan ikke økten lagres. Et tomt felt ble før til ett minutt. */
export const validDraft = () => { const m = parse(S.draft?.minutes); return m !== null && m >= 1 && m <= 2880; };
/** @param {number} [end] */
export function finish(end) {
  const b = live(); if (!b || (S.draft && !validDraft())) return;
  if (S.draft) settle(S.draft);
  const exercises = clean(b);
  // En økt fra klokka finnes uten øvelser også.
  const from = S.draft ? S.log.find((x) => x.id === S.draft?.editId) : null, bare = !!from && from.source !== 'manual';
  if (!exercises.length && !bare) return discard();
  const left = b.exercises.reduce((a, e) => a + e.sets.filter((s) => !s.done && !s.warm).length, 0);
  const fn = () => {
    if (b === S.draft) {
      const d = S.draft, old = S.log.find((x) => x.id === d.editId), min = Math.max(1, Math.round(parse(d.minutes) ?? 0));
      const same = old && Math.max(1, Math.round(old.durationSec / 60)) === min;
      return store(make({ date: d.date, ...moved(old, d.date), durationSec: same ? old.durationSec : min * 60, type: !exercises.length && old?.sport ? 'annet' : 'styrke', note: d.note?.trim() || undefined, ...named(old, d.name, 'Styrke'), templateId: exercises.length ? d.templateId : null, exercises }, d.editId), 'draft');
    }
    const n = /** @type {Session} */ (b);
    store(make({ date: n.date, start: n.start, durationSec: Math.max(1, Math.round(((end ?? Date.now()) - n.start) / 1000)), type: 'styrke', note: n.note?.trim() || undefined, name: n.name, templateId: n.templateId, exercises }), 'session');
  };
  if (left) return set({ ask: { title: left === 1 ? '1 sett er ikke fullført' : `${left} sett er ikke fullført`, yes: S.draft ? 'Lagre uten' : 'Fullfør økten', no: 'Tilbake', fn } });
  fn();
}
/** @param {string} id */
export const remove = (id) => set({ ask: { title: 'Slette økten?', yes: 'Slett', no: 'Behold', bad: true, fn: () => {
  // Bare id-en beholdes, så slettingen kan synkes senere.
  const w = /** @type {Workout} */ (/** @type {unknown} */ ({ id, deletedAt: Date.now(), updatedAt: Date.now() })), draft = S.draft?.editId === id;
  S.all = S.all.filter((x) => x.id !== id).concat(w); refreshLog();
  if (draft) S.draft = null;
  S.form = null; S.detail = null; S.picking = false;
  guard(db.saveWorkout(w, draft ? 'draft' : undefined)); draw();
} } });

// ---------- faste økter ----------
/** @param {string|null} id */
export function openTemplate(id) { const t = templateById(id); S.tpl = { id: t ? t.id : null, name: t ? t.name : '', exercises: t ? [...t.exercises] : [], plan: { ...t?.plan }, pairs: t ? kept(t.pairs, t.exercises) : [], dirty: false }; draw(); }
/** @param {(t: NonNullable<typeof S.tpl>) => void} fn */
function editTemplate(fn) { if (!S.tpl) return; fn(S.tpl); S.tpl.dirty = true; draw(); }
/** @param {string} v */
export const nameTemplate = (v) => editTemplate((t) => { t.name = v; });
/** Flytter en øvelse til en annen plass. @param {number} from @param {number} to */
export const sortExercise = (from, to) => { if (from !== to && S.tpl?.exercises[from] && S.tpl.exercises[to]) editTemplate((t) => { const id = t.exercises[from]; t.exercises.splice(to, 0, ...t.exercises.splice(from, 1)); t.exercises = gather(t.exercises, t.pairs, id); t.pairs = kept(t.pairs, t.exercises); }); };
/** @param {number} i @param {'sets'|'reps'} field @param {number} dir */
export const stepPlan = (i, field, dir) => editTemplate((t) => {
  const id = t.exercises[i], x = exercise(id), p = planOf(t, id);
  t.plan[id] = { ...p, [field]: Math.min(field === 'sets' ? 12 : 600, Math.max(1, p[field] + dir * (field === 'reps' && x.kind === 'time' ? 5 : 1))) };
});
/** @param {number} i */
export const dropExercise = (i) => editTemplate((t) => { t.exercises.splice(i, 1); t.pairs = kept(t.pairs, t.exercises); });
export const validTemplate = () => !!S.tpl && !!S.tpl.name.trim() && S.tpl.exercises.length > 0;
/** @param {Template[]} list */
function storeTemplates(list) { S.templates = list; S.tpl = null; S.picking = false; guard(db.saveDoc('templates', { list })); draw(); }
export function saveTemplate() {
  const t = S.tpl; if (!t || !validTemplate()) return;
  const v = { name: t.name.trim(), exercises: t.exercises, plan: Object.fromEntries(Object.entries(t.plan).filter(([x]) => t.exercises.includes(x))), pairs: kept(t.pairs, t.exercises) };
  if (t.id) return storeTemplates(S.templates.map((x) => (x.id === t.id ? { ...x, ...v } : x)));
  storeTemplates([...S.templates, { id: crypto.randomUUID(), ...v }]);
}
/** Kalles hvert sekund. */
export const tick = () => { const had = S.ask; checkForgotten(); if (S.ask !== had) draw(); };
export const closeTemplate = () => (S.tpl?.dirty ? set({ ask: { title: 'Forkaste endringene?', yes: 'Forkast', no: 'Fortsett å redigere', bad: true, fn: () => { S.tpl = null; } } }) : set({ tpl: null }));
export const deleteTemplate = () => { const t = S.tpl; if (t?.id) set({ ask: { title: `Slette ${templateById(t.id)?.name}?`, yes: 'Slett', no: 'Behold', bad: true, fn: () => storeTemplates(S.templates.map((x) => (x.id === t.id ? { ...x, deleted: true } : x))) } }); };

/** Idretten i skjemaet. Den velges, og følger aldri navnet. @param {Form} f */
export const formIcon = (f) => (f.type === 'lop' ? 'lop' : sportIcon(f.sport));
/** Navnet en ny økt får av idretten. De som ikke står i lista, må man navngi selv. @param {string} k */
const plainName = (k) => (k === 'lop' ? 'Løpetur' : k === 'kondisjon' || k === 'klokke' ? '' : entry(k)[1]);
/** Økten slik den blir med idretten i skjemaet. Den klokka oppga, røres aldri. @param {Form} f @param {Workout|undefined} old @returns {Partial<Workout>} */
function sportFields(f, old) {
  const run = f.type === 'lop';
  if (old && old.source !== 'manual') return f.picked ? { type: f.type, pick: run ? (old.sport ? 'running' : undefined) : f.sport === old.sport ? undefined : f.sport } : {};
  const k = sportIcon(f.sport); return { type: f.type, sport: run ? undefined : f.picked || old?.sport ? f.sport : entry(k)[2] };
}
/** @param {Form} f */
const oldOf = (f) => S.log.find((w) => w.id === f.id);
/** @param {Form} f */
export const formSport = (f) => { const old = oldOf(f); return sportLabel(/** @type {Workout} */ ({ source: 'manual', ...old, name: '', raw: old?.raw ?? old?.name, ...sportFields(f, old) })); };
/** Navnet økten får når man ikke skriver noe selv. @param {Form} f */
const autoName = (f) => { const old = oldOf(f); return old && old.source !== 'manual' ? shownName({ ...old, ...sportFields(f, old) }, old.raw ?? old.name) : plainName(formIcon(f) === 'klokke' && isCardio('klokke', f.sport) ? 'kondisjon' : formIcon(f)); };
/** Distansen og høydemeterne fra økten, slik de vises for idretten i skjemaet. I ballspill og alpint er noen av dem skjult. @param {Form} f */
const kmText = (f) => { const old = oldOf(f), v = old && kmShown({ ...old, ...sportFields(f, old) }); return v ? inUnit(v, formFields(f).km) : ''; };
/** @param {Form} f */
const upText = (f) => { const old = oldOf(f), v = old && upShown({ ...old, ...sportFields(f, old) }); return v ? String(v) : ''; };
/** Bytter idrett. Tallene regnes om, så 1,5 km blir 1500 m, og navnet følger med når man ikke har skrevet et eget. @param {string} k */
export function setSport(k) {
  const f = S.form; if (!f) return; S.sporting = false;
  const km = kmOf(f), sec = secondsOf(f), auto = f.name.trim() === autoName(f), was = formFields(f), ownKm = f.km.trim() !== kmText(f), ownUp = f.up.trim() !== upText(f);
  f.type = k === 'lop' ? 'lop' : 'annet'; f.sport = entry(k)[2]; f.picked = true;
  // Det som ikke er rettet her, hentes fra økten igjen, så et bytte fram og tilbake ikke mister noe.
  const now = formFields(f); if (!ownKm) f.km = kmText(f); else if (km !== null && (now.km === 'm') !== (was.km === 'm')) f.km = inUnit(km, now.km);
  // Høydemeter som er skrevet inn på en fjelltur, skal ikke følge med til svømming eller tennis.
  if (!ownUp || !now.up) f.up = upText(f);
  if (!f.up) f.more = f.more.filter((x) => x !== 'up');
  for (const [k, v] of [['km', f.km], ['up', f.up]]) if (v && !f.more.includes(k)) f.more.push(k);
  if (sec !== null) { if (f.type === 'lop') { f.h = ''; f.min = String(Math.floor(sec / 60)); f.sec = String(sec % 60).padStart(2, '0'); } else { f.sec = ''; setTime(f, Math.round(sec / 60)); } }
  if (auto) f.name = autoName(f);
  draw();
}
/** @param {Form} f */
export const formFields = (f) => fieldsOf(formIcon(f));
/** @param {number} km @param {string} [unit] */
const inUnit = (km, unit) => String(unit === 'm' ? Math.round(km * 1000) : Math.round(km * 100) / 100).replace('.', ',');
/** @param {Form} f @returns {number|null} */
const kmOf = (f) => { const v = parse(f.km); return v === null ? null : formFields(f).km === 'm' ? v / 1000 : v; };
/** @param {Form} f @param {number} min */
function setTime(f, min) { const split = formFields(f).h; f.h = split ? String(Math.floor(min / 60)) : ''; f.min = String(split ? min % 60 : min); }
/** Tiden i sekunder, eller null når den ikke er gyldig. @param {Form} f */
function secondsOf(f) {
  const min = parse(f.min || (f.h.trim() ? '0' : '')), h = f.h.trim() ? parse(f.h) : 0, sec = f.sec.trim() ? parse(f.sec) : 0;
  return min === null || h === null || sec === null || sec > 59 || !Number.isInteger(sec) ? null : Math.round(h * 3600 + min * 60 + sec);
}
/** @param {Form} f */
export function validForm(f) {
  const sec = secondsOf(f), km = kmOf(f), up = parse(f.up);
  return sec !== null && sec >= 30 && sec <= 2880 * 60 && (!f.up.trim() || (up !== null && up <= 9000)) && (km !== null ? km <= 1000 && (f.type === 'annet' || km > 0) : f.type === 'annet' && !f.km.trim());
}
/** @param {'name'|'km'|'h'|'min'|'sec'|'up'|'date'} field @param {string} v */
export function setForm(field, v) {
  const f = S.form; if (!f || (field === 'date' && !validDate(v))) return;
  f[field] = v;
  draw();
}
/** Viser et felt som ikke hører til idretten, eller som er valgfritt. @param {string} field */
export const moreForm = (field) => { if (S.form && !S.form.more.includes(field)) { S.form.more.push(field); draw(); } };
/** Pluss og minus. Tiden går i hele minutter for løping, ellers til nærmeste fem. @param {string} field @param {number} dir */
export function stepForm(field, dir) {
  const f = S.form; if (!f) return;
  /** @param {number|null} v @param {number} by @param {number} first */
  const to = (v, by, first) => (v === null ? (dir > 0 ? first : 0) : Math.max(0, dir > 0 ? Math.floor(v / by + 1e-6) * by + by : Math.ceil(v / by - 1e-6) * by - by));
  if (field === 'km') { const m = formFields(f).km === 'm', by = m ? 50 : f.type === 'lop' ? 0.1 : 0.5; f.km = String(Math.round(to(parse(f.km), by, m ? 500 : 5) * 100) / 100).replace('.', ','); } else if (field === 'up') f.up = String(to(parse(f.up), 50, 300));
  else { const s = secondsOf(f), run = f.type === 'lop'; if (run) { f.min = String(s === null ? (dir > 0 ? 30 : 0) : Math.max(0, Math.floor(s / 60) + dir)); } else setTime(f, to(s === null ? null : Math.round(s / 60), 5, 60)); }
  draw();
}
export function saveForm() {
  const f = S.form; if (!f || !validForm(f)) return;
  const old = S.log.find((w) => w.id === f.id), sec = Number(secondsOf(f)), min = Math.max(1, Math.round(sec / 60)), up = Math.round(parse(f.up) ?? 0);
  // Andre økter vises i hele minutter. Er de ikke endret, beholdes sekundene fra klokka. Det samme gjelder distansen.
  const same = old && f.type === 'annet' && old.type === 'annet' && Math.max(1, Math.round(old.durationSec / 60)) === min, kept = !!old && f.km.trim() === kmText(f), km = kept ? old.km : kmOf(f) || null;
  /** @type {Partial<Workout>} */ const more = f.up.trim() === upText(f) ? {} : { gm: { ...old?.gm, elev: up || undefined } };
  if (old && !kept && old.source !== 'manual') more.ownKm = 1;
  const kind = sportFields(f, old), k = formIcon(f), blank = f.type === 'lop' ? 'Løpetur' : k === 'klokke' ? (isCardio(k, f.sport) ? 'Kondisjon' : 'Annet') : entry(k)[1];
  store(make({ date: f.date, ...moved(old, f.date), durationSec: same ? old.durationSec : f.type === 'lop' ? sec : min * 60, type: f.type, ...kind, ...named(old && { ...old, ...kind }, f.name, blank), km, ...more }, f.id));
}
export function answer(/** @type {boolean} */ yes) { const a = S.ask; S.ask = null; if (yes && a) a.fn(); draw(); }

// ---------- form, setning etter økten og kollisjoner ----------
/** @type {{log:Workout[], form:ReturnType<typeof runForm>}|null} */ let cached = null;
/** Løpeformen regnes bare ut på nytt når øktene er endret. */
export const formOf = () => { if (cached?.log !== S.log) cached = { log: S.log, form: runForm(S.log) }; return cached.form; };
/** @type {{log:Workout[], health:typeof S.health, list:import('./vo2.js').Estimate[]}|null} */ let vo2 = null;
/** Vårt eget estimat på VO2-maks etter hver tur. */
/** @param {import('./illness.js').Sick} sick */
const saveSick = (sick) => { set({ sick, sickAsk: false }); guard(db.saveKv('sick', sick)); };
/** Melder fra om sykdom. En ny melding mens man er syk, endrer bare hvor syk man er. @param {'lett'|'feber'} kind */
export const fallSick = (kind) => { const l = S.sick?.list ?? [], now = l.find((p) => !p.to); saveSick({ no: null, list: now ? l.map((p) => (p === now ? { ...p, kind } : p)) : [...l.slice(-19), { from: S.today, to: null, kind }] }); };
/** Frisk igjen. Ble det meldt ved en feil samme dag, blir det borte. */
export const getWell = () => saveSick({ no: S.today, list: (S.sick?.list ?? []).flatMap((p) => (p.to ? [p] : p.from === S.today ? [] : [{ ...p, to: S.today }])) });
/** Nei på spørsmålet om man kjenner seg syk. Det stilles igjen neste dag hvis pulsen fortsatt er høy. */
export const notSick = () => saveSick({ list: S.sick?.list ?? [], no: S.today });
/** Åpner en måling fra Helse, med den korteste perioden som har nok å vise. @param {NonNullable<typeof S.vital>} k */
export const openVital = (k) => { if (k === 'syk') { set({ vital: k }); return; } const R = trusted(S.health?.rows ?? []), L = PERIODS.map((p) => p[0]), n = L.find((d) => spans(R, k, S.today, d).filter((p) => p.v !== null).length > 2); set({ vital: k, night: null, vitalPeriod: n ?? L[0] }); };
export const vo2Of = () => { if (vo2?.log !== S.log || vo2.health !== S.health) vo2 = { log: S.log, health: S.health, list: estimates(S.log, trusted(S.health?.rows ?? []), formOf()) }; return vo2.list; };
export const vo2Now = (/** @type {string} */ date) => capacityAt(vo2Of(), date);
export const fiveNow = () => fiveK(vo2Of(), S.today);
/** @param {Workout} w */
export const insightOf = (w) => (!current(w.date, S.today) ? null : insight(w, S.log, exercise, w.type === 'lop' ? formOf() : null));
/** @param {Planned} p */
const legDay = (p) => { const t = templateById(p.templateId); return t ? heavyLegs(t.exercises.map((id) => ({ id, sets: planOf(t, id).sets })), exercise) : legText(`${p.name} ${p.detail ?? ''}`); };
/** Planlagte løpeturer som kommer dagen etter en tung beinøkt. @param {Planned} [extra] den som redigeres */
export const planClashes = (extra) => clashes(extra ? [...S.plan.filter((p) => p.id !== extra.id), extra] : S.plan, S.log, legDay, exercise);

// ---------- ukeplan ----------
export const PLAN_AHEAD = 8, PLAN_BACK = 12; // uker
/** Kalenderen bytter mellom måned og uke, og blir på dagen som vises. @param {string} view */
export function showCalendar(view) {
  if ((view === 'uke') === !!S.planWeek) return;
  S.monthDir = 0; S.calDir = view === 'uke' ? 1 : -1;
  if (view === 'uke') S.planWeek ??= weekStart(S.day);
  else if (S.planWeek) {
    const from = S.planWeek, end = addDays(from, 6); S.planWeek = null;
    if (S.day < from || S.day > end) S.day = from > S.today ? from : S.today <= end ? S.today : end;
    S.month = S.day.slice(0, 7);
  }
  draw();
}
/** Legg til en økt som er gjort, på en dag i uka. @param {string} day */
export const addOn = (day) => set({ day, month: day.slice(0, 7), adding: true });
/** Bakover til den første økten, fram så langt det kan planlegges. @param {number} n */
export const planMoves = (n) => { const to = S.planWeek && addDays(S.planWeek, 7 * n), now = weekStart(S.today), back = addDays(now, -7 * PLAN_BACK), first = S.log[0]?.date; return !!to && (to >= back || (!!first && to >= weekStart(first))) && to <= addDays(now, 7 * PLAN_AHEAD); };
/** @param {number} n */
export const movePlan = (n) => { if (S.planWeek && planMoves(n)) set({ planWeek: addDays(S.planWeek, 7 * n), monthDir: n }); };
/** @param {string} monday */
export const planOfWeek = (monday) => S.plan.filter((p) => p.date >= monday && p.date <= addDays(monday, 6));
/** @param {Planned[]} list */
function storePlan(list) { S.plan = trimPlan(list, S.today); S.planAdd = null; S.planForm = null; guard(db.saveDoc('plan', { list: S.plan })); draw(); }
const planId = () => crypto.randomUUID().slice(0, 8);
/** @param {string} what styrke, lop eller en idrett @param {string} [templateId] */
export function planNew(what, templateId) {
  const date = S.planAdd; if (!date) return;
  const t = templateById(templateId);
  if (t) return storePlan([...S.plan, { id: planId(), date, type: 'styrke', templateId: t.id, name: t.name }]);
  const type = what === 'styrke' || what === 'lop' ? what : 'annet';
  set({ planAdd: null, planForm: { id: '', date, type, templateId: null, name: type === 'styrke' ? 'Styrke' : plainName(what), detail: '', ...(type === 'annet' ? { sport: entry(what)[2] } : {}) } });
}
/** @param {string} id */
export const editPlan = (id) => { const p = S.plan.find((x) => x.id === id); if (p) set({ planForm: { ...p } }); };
/** @param {'name'|'detail'|'date'} field @param {string} v */
export function setPlanForm(field, v) {
  if (!S.planForm || (field === 'date' && !(/^\d{4}-\d\d-\d\d$/.test(v) && v >= addDays(S.today, -7 * PLAN_BACK) && v <= addDays(weekStart(S.today), 7 * PLAN_AHEAD + 6)))) return;
  S.planForm[field] = v; draw();
}
export function savePlan() {
  const f = S.planForm; if (!f || !f.name.trim()) return;
  const p = { ...f, id: f.id || planId(), name: f.name.trim(), detail: f.detail?.trim() || undefined };
  if (S.planWeek) S.planWeek = weekStart(p.date);
  storePlan([...S.plan.filter((x) => x.id !== p.id), p]);
}
/** En planlagt økt dras til en annen dag. @param {string} id @param {string} date */
export const shiftPlan = (id, date) => { if (date >= S.today && S.plan.some((p) => p.id === id && p.date !== date)) storePlan(S.plan.map((p) => (p.id === id ? { ...p, date } : p))); };
export const dropPlan = () => { const f = S.planForm; if (f) storePlan(S.plan.filter((x) => x.id !== f.id)); };
/** Fyller en tom uke med det samme som uka før. */
export function copyPlan() {
  const w = S.planWeek; if (!w || planOfWeek(w).length) return;
  storePlan([...S.plan, ...planOfWeek(addDays(w, -7)).map((p) => ({ ...p, id: planId(), date: addDays(p.date, 7) }))]);
}
