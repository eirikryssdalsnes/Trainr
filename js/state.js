// All tilstand og alle handlinger. Hver endring i en økt lagres med en gang.
import { dateKey, daysInMonth, makeKey, addMonths, parts } from './dates.js';
import { byTime, previous } from './calc.js';
import { parse } from './format.js';
import { TEMPLATES, exercise } from './data/program.js';
import * as db from './db.js';

/** @typedef {import('./calc.js').Workout} Workout */
/** @typedef {import('./data/program.js').Template} Template */
/** kg og reps er tekst mens de skrives, null når de mangler. @typedef {{kg:number|string|null, reps:number|string|null, done:boolean}} LiveSet */
/** @typedef {{id:string, sets:LiveSet[]}} LiveExercise */
/** @typedef {{name:string, templateId:string|null, date:string, open:number, exercises:LiveExercise[]}} Base */
/** @typedef {Base & {start:number, restUntil:number, min:boolean}} Session */
/** @typedef {Base & {editId:string|null, minutes:number|string, sel:[number,number]|null, dirty:boolean}} Draft */
/** @typedef {{id:string|null, type:'lop'|'annet', date:string, name:string, km:string, min:string}} Form */
/** @typedef {{title:string, yes:string, no:string, bad?:boolean, fn:()=>void}} Ask */

export const REST_MS = 90000;
const today = dateKey();

export const S = {
  ready: false,
  /** @type {string|null} */ error: null,
  /** @type {Workout[]} */ all: [],
  /** @type {Workout[]} */ log: [],
  /** @type {Session|null} */ session: null,
  /** @type {Draft|null} */ draft: null,
  tab: 'idag', today, day: today, month: today.slice(0, 7),
  openTemplate: 'overkropp', dev: 'styrke', lift: 'benk', metric: 'rm', period: 91,
  /** @type {Template[]} */ templates: TEMPLATES,
  /** Fast økt som redigeres. @type {{id:string|null, name:string, exercises:string[], dirty:boolean}|null} */ tpl: null,
  /** Fra Garmin, via databasen. @type {{rows:import('./health.js').Day[], syncedAt:number|null, error:string|null, expires:string|null}|null} */ health: null,
  /** @type {string|null} */ detail: null,
  picking: false, query: '', muscle: 'Favoritter',
  /** Bare det Eirik har endret. Resten følger lista i program.js. @type {Record<string, boolean>} */ favorites: {},
  adding: false,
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

export async function init() {
  try {
    const d = await db.load();
    S.all = d.workouts; S.session = d.session; S.draft = d.draft; S.favorites = d.favorites; S.profile = d.profile; S.templates = d.templates || TEMPLATES; S.health = d.health; refreshLog();
    navigator.storage?.persist?.().catch(() => {});
  } catch { S.error = 'Får ikke åpnet lagringen på telefonen'; }
  S.ready = true; draw();
}
/** Leser inn det synken har hentet. Pågående økt og kladd røres ikke. */
export async function reload() { const d = await db.load(); S.all = d.workouts; S.favorites = d.favorites; S.profile = d.profile; S.templates = d.templates || TEMPLATES; S.health = d.health; refreshLog(); draw(); }
/** Kalles når appen vises igjen, så «i dag» stemmer etter midnatt. */
export function wake() {
  const t = dateKey();
  if (t !== S.today) { if (S.day === S.today) { S.day = t; S.month = t.slice(0, 7); } S.today = t; }
  draw();
}

// ---------- hjelpere ----------
export const live = () => S.draft || (S.session && !S.session.min ? S.session : null);
/** Finner også slettede, til ikonet på gamle økter. @param {string|null|undefined} id */
export const templateById = (id) => S.templates.find((t) => t.id === id) || null;
export const activeTemplates = () => S.templates.filter((t) => !t.deleted);
/** @param {Template} t */
export const templateIcon = (t) => t.icon || t.exercises[0] || 'overkropp';
/** @param {LiveSet} s */
export const validSet = (s) => { const kg = parse(s.kg), r = parse(s.reps); return kg !== null && kg <= 1500 && r !== null && r >= 1 && r <= 999 && Number.isInteger(r); };
/** @param {Base} b */
const clean = (b) => b.exercises.map((e) => ({ id: e.id, sets: e.sets.filter((s) => s.done && validSet(s)).map((s) => ({ kg: Number(parse(s.kg)), reps: Number(parse(s.reps)) })) })).filter((e) => e.sets.length);

/** Setter fylles ut fra forrige gang. Er øvelsen ny, er vekten tom. @param {string} id @param {string} date @param {boolean} done @param {boolean} [planned] @returns {LiveExercise} */
function prepare(id, date, done, planned) {
  const x = exercise(id), p = previous(S.log, id, date);
  /** @type {LiveSet[]} */
  const sets = p ? p.sets.map((s) => ({ kg: s.kg, reps: s.reps, done })) : [];
  while (sets.length < (p && !planned ? 1 : x.sets)) { const l = sets[sets.length - 1]; sets.push(l ? { ...l } : { kg: x.kind ? 0 : null, reps: x.reps, done: false }); }
  return { id, sets };
}
const openPicker = () => { S.picking = true; S.query = ''; S.muscle = 'Favoritter'; };
/** @param {string} id */
export const isFavorite = (id) => S.favorites[id] ?? !!exercise(id).favorite;
/** @param {string} id */
export function toggleFavorite(id) { S.favorites[id] = !isFavorite(id); guard(db.saveDoc('favorites', { marks: S.favorites })); draw(); }

// ---------- navigasjon ----------
/** @param {string} tab */
export const go = (tab) => { S.tab = tab; draw(); };
/** @param {string} date */
export const goDay = (date) => { S.tab = 'kalender'; S.day = date; S.month = date.slice(0, 7); draw(); };
/** @param {number} n */
export function moveMonth(n) {
  const m = addMonths(S.month, n), now = S.today.slice(0, 7);
  if (m > now) return;
  const { y, m: mm } = parts(m + '-01');
  S.month = m; S.day = m === now ? S.today : makeKey(y, mm, daysInMonth(y, mm)); draw();
}
/** @param {Partial<typeof S>} v */
export const set = (v) => { Object.assign(S, v); draw(); };

// ---------- pågående økt ----------
/** @param {string|null} templateId */
export function begin(templateId) {
  if (S.session) return set({ ask: { title: 'Du har allerede en økt i gang', yes: 'Åpne økten', no: 'Lukk', fn: () => expand() } });
  const t = templateById(templateId);
  set({ ask: { title: t ? `Starte ${t.name}?` : 'Starte tom økt?', yes: 'Start økten', no: 'Avbryt', fn: () => start(t) } });
}
/** @param {import('./data/program.js').Template|null} t */
function start(t) {
  const now = Date.now(), date = dateKey(now);
  S.today = date;
  S.session = { name: t ? t.name : 'Styrke', templateId: t ? t.id : null, date, start: now, open: 0, restUntil: 0, min: false, exercises: t ? t.exercises.map((id) => prepare(id, date, false, true)) : [] };
  S.detail = null;
  if (t) S.picking = false; else openPicker();
  keep('session'); draw();
}
export function expand() { if (!S.session) return; S.session.min = false; S.detail = null; keep('session'); draw(); }
export function minimize() { if (!S.session) return; S.session.min = true; S.picking = false; keep('session'); draw(); }
export function skipRest() { if (!S.session) return; S.session.restUntil = 0; keep('session'); draw(); }

// ---------- etterregistrering og redigering ----------
/** @param {string|null} templateId */
export function addStrength(templateId) {
  const t = templateById(templateId);
  S.draft = { editId: null, name: t ? t.name : 'Styrke', templateId: t ? t.id : null, date: S.day, minutes: 60, open: 0, sel: null, dirty: true, exercises: t ? t.exercises.map((id) => prepare(id, S.day, true, false)) : [] };
  S.adding = false;
  if (t) S.picking = false; else openPicker();
  keep('draft'); draw();
}
/** @param {'lop'|'annet'} type */
export const addCardio = (type) => set({ adding: false, form: { id: null, type, date: S.day, name: type === 'lop' ? 'Løpetur' : 'Ski', km: '', min: '' } });
/** @param {string} id */
export function editWorkout(id) {
  const w = S.log.find((x) => x.id === id);
  if (!w) return;
  const minutes = Math.max(1, Math.round(w.durationSec / 60));
  if (w.type !== 'styrke') return set({ form: { id, type: w.type, date: w.date, name: w.name, km: w.km ? String(w.km).replace('.', ',') : '', min: String(minutes) } });
  S.draft = { editId: id, name: w.name, templateId: w.templateId, date: w.date, minutes, open: 0, sel: null, dirty: false, exercises: w.exercises.map((e) => ({ id: e.id, sets: e.sets.map((s) => ({ ...s, done: true })) })) };
  S.picking = false; keep('draft'); draw();
}

// ---------- endringer i åpen økt ----------
/** @param {(b: Session|Draft) => void} fn @param {boolean} [quiet] endrer bare visningen */
function edit(fn, quiet) {
  const b = live(); if (!b) return;
  fn(b);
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
  for (const q of sets.slice(j + 1)) if (parse(q.kg) === null) { q.kg = s.kg; q.done = validSet(q); }
}
/** @param {number} i */
export const toggleExercise = (i) => edit((b) => { if (S.draft) settle(S.draft); b.open = b.open === i ? -1 : i; }, true);

/** @param {'kg'|'reps'} field @param {number} i @param {number} j @param {number|string} v */
export const setValue = (field, i, j, v) => edit((b) => {
  const sets = b.exercises[i].sets;
  sets[j][field] = v;
  // Ny vekt følger med til de neste ufullførte settene. Reps gjør ikke det.
  if (b === S.session && field === 'kg') for (const q of sets.slice(j + 1)) if (!q.done) q.kg = v;
});
/** @param {'kg'|'reps'} field @param {number} i @param {number} j @param {number} dir */
export function stepValue(field, i, j, dir) {
  const b = live(); if (!b) return;
  const x = exercise(b.exercises[i].id), cur = parse(b.exercises[i].sets[j][field]);
  if (field === 'reps') return setValue('reps', i, j, Math.max(1, Math.round(cur ?? 0) + dir * (x.kind === 'time' ? 5 : 1)));
  setValue('kg', i, j, cur === null ? (dir > 0 ? x.first : 0) : Math.max(0, Math.round((cur + dir * x.step) * 100) / 100));
}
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
    n.restUntil = Date.now() + REST_MS;
    if (n.exercises[i].sets.every((q) => q.done)) n.open = n.exercises.findIndex((e) => e.sets.some((q) => !q.done));
  });
}
/** @param {number} i @param {number} j */
export function tapSet(i, j) {
  if (S.draft) return edit(() => { const d = /** @type {Draft} */ (S.draft); settle(d); d.sel = [i, j]; }, true);
  if (Date.now() - lastDone < 400) return;
  if (S.session?.exercises[i].sets[j].done) edit((b) => { b.exercises[i].sets[j].done = false; });
}
/** @param {number} i */
export const addSet = (i) => edit((b) => {
  if (S.draft) settle(S.draft);
  const sets = b.exercises[i].sets, l = sets[sets.length - 1];
  sets.push({ kg: parse(l.kg), reps: parse(l.reps) ?? exercise(b.exercises[i].id).reps, done: !!S.draft && validSet(l) });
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
export const pickExercise = (id) => (S.tpl ? editTemplate((t) => { t.exercises.push(id); S.picking = false; }) : edit((b) => {
  if (S.draft) settle(S.draft);
  b.exercises.push(prepare(id, b.date, !!S.draft)); b.open = b.exercises.length - 1; S.picking = false;
}));
export const showPicker = () => { openPicker(); draw(); };
/** @param {number|string} v */
export const setMinutes = (v) => edit(() => { if (S.draft) S.draft.minutes = v; });
/** @param {number} n */
export const stepMinutes = (n) => setMinutes(Math.max(5, Math.round(parse(S.draft?.minutes) ?? 0) + n));

// ---------- fullfør, lagre, slett ----------
/** @param {Workout} w @param {'session'|'draft'} [clear] */
function store(w, clear) {
  S.all = S.all.filter((x) => x.id !== w.id).concat(w); refreshLog();
  if (clear) S[clear] = null;
  S.form = null; S.picking = false; S.detail = w.id; S.tab = 'kalender'; S.day = w.date; S.month = w.date.slice(0, 7);
  guard(db.saveWorkout(w, clear)); draw();
}
/** @param {Partial<Workout> & Pick<Workout,'date'|'durationSec'|'type'|'name'>} v @param {string|null} [id] @returns {Workout} */
function make(v, id) {
  const old = id ? S.all.find((x) => x.id === id) : null, now = Date.now();
  return { id: id || crypto.randomUUID(), start: null, templateId: null, km: null, exercises: [], source: 'manual', garminActivityId: null, createdAt: now, ...old, ...v, updatedAt: now };
}
export function discard() {
  const d = !!S.draft;
  set({ ask: { title: d ? 'Forkaste endringene?' : 'Forkaste økten?', yes: 'Forkast', no: d ? 'Fortsett å redigere' : 'Fortsett å trene', bad: true, fn: () => { S[d ? 'draft' : 'session'] = null; S.picking = false; keep(d ? 'draft' : 'session'); draw(); } } });
}
export function closeDraft() { if (S.draft?.dirty) return discard(); S.draft = null; keep('draft'); draw(); }
export function finish() {
  const b = live(); if (!b) return;
  if (S.draft) settle(S.draft);
  const exercises = clean(b);
  if (!exercises.length) return discard();
  const left = b.exercises.reduce((a, e) => a + e.sets.filter((s) => !s.done).length, 0);
  const fn = () => {
    if (b === S.draft) {
      const d = S.draft, old = S.log.find((x) => x.id === d.editId), min = Math.max(1, Math.round(parse(d.minutes) ?? 0));
      const same = old && Math.max(1, Math.round(old.durationSec / 60)) === min;
      return store(make({ date: d.date, durationSec: same ? old.durationSec : min * 60, type: 'styrke', name: d.name, templateId: d.templateId, exercises }, d.editId), 'draft');
    }
    const n = /** @type {Session} */ (b);
    store(make({ date: n.date, start: n.start, durationSec: Math.max(1, Math.round((Date.now() - n.start) / 1000)), type: 'styrke', name: n.name, templateId: n.templateId, exercises }), 'session');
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
export function openTemplate(id) { const t = templateById(id); S.tpl = { id: t ? t.id : null, name: t ? t.name : '', exercises: t ? [...t.exercises] : [], dirty: false }; draw(); }
/** @param {(t: NonNullable<typeof S.tpl>) => void} fn */
function editTemplate(fn) { if (!S.tpl) return; fn(S.tpl); S.tpl.dirty = true; draw(); }
/** @param {string} v */
export const nameTemplate = (v) => editTemplate((t) => { t.name = v; });
/** @param {number} i */
export const raiseExercise = (i) => editTemplate((t) => { if (i > 0) t.exercises.splice(i - 1, 0, ...t.exercises.splice(i, 1)); });
/** @param {number} i */
export const dropExercise = (i) => editTemplate((t) => { t.exercises.splice(i, 1); });
export const validTemplate = () => !!S.tpl && !!S.tpl.name.trim() && S.tpl.exercises.length > 0;
/** @param {Template[]} list */
function storeTemplates(list) { S.templates = list; S.tpl = null; S.picking = false; guard(db.saveDoc('templates', { list })); draw(); }
export function saveTemplate() {
  const t = S.tpl; if (!t || !validTemplate()) return;
  const v = { name: t.name.trim(), exercises: t.exercises };
  if (t.id) return storeTemplates(S.templates.map((x) => (x.id === t.id ? { ...x, ...v } : x)));
  const id = crypto.randomUUID(); S.openTemplate = id; storeTemplates([...S.templates, { id, ...v }]);
}
export const closeTemplate = () => (S.tpl?.dirty ? set({ ask: { title: 'Forkaste endringene?', yes: 'Forkast', no: 'Fortsett å redigere', bad: true, fn: () => { S.tpl = null; } } }) : set({ tpl: null }));
export const deleteTemplate = () => { const t = S.tpl; if (t?.id) set({ ask: { title: `Slette ${templateById(t.id)?.name}?`, yes: 'Slett', no: 'Behold', bad: true, fn: () => storeTemplates(S.templates.map((x) => (x.id === t.id ? { ...x, deleted: true } : x))) } }); };

/** @param {Form} f */
export function validForm(f) {
  const min = parse(f.min), km = parse(f.km);
  return min !== null && min >= 0.5 && min <= 2880 && (km !== null ? km <= 1000 && (f.type === 'annet' || km > 0) : f.type === 'annet' && !f.km.trim());
}
/** @param {'name'|'km'|'min'} field @param {string} v */
export const setForm = (field, v) => { if (S.form) { S.form[field] = v; draw(); } };
export function saveForm() {
  const f = S.form; if (!f || !validForm(f)) return;
  const old = S.log.find((w) => w.id === f.id), min = Math.max(1, Math.round(Number(parse(f.min))));
  const same = old && Math.max(1, Math.round(old.durationSec / 60)) === min;
  store(make({ date: f.date, durationSec: same ? old.durationSec : min * 60, type: f.type, name: f.name.trim() || (f.type === 'lop' ? 'Løpetur' : 'Annet'), km: parse(f.km) || null }, f.id));
}
export function answer(/** @type {boolean} */ yes) { const a = S.ask; S.ask = null; if (yes && a) a.fn(); draw(); }
