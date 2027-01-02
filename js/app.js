// Oppstart, tegning og trykk.
import * as A from './state.js';
import * as U from './account.js';
import * as sync from './sync/sync.js';
import * as W from './watch/watch.js';
import { account, pauseAsk } from './views/account.js';
import { watch } from './views/watch.js';
import * as N from './intro.js';
import * as back from './back.js';
import * as film from './film.js';
import { acceptPauseAlert, declinePauseAlert, offerPauseAlert, startPauseAlert, togglePauseAlert } from './pause.js';
import './platform.js';
import { install } from './views/install.js';
import { intro } from './views/intro.js';
import { S } from './state.js';
import { renderSlots } from './morph.js';
import { armSound, chime, keepAwake } from './device.js';
import { boxOf, closeBar, dismiss, finishLeaving, grow, holdStill, isLeaving, leave, listen, openBar, swallow } from './gestures.js';
import { clock } from './format.js';
import { dateKey } from './dates.js';
import { M } from './data/icons.js';
import { calendar, progress, today, training, vital } from './views/tabs.js';
import { ask, cardio, choose, detail, list, logging, lifts, mini, picker, sheets, sportPick, template } from './views/overlays.js';
import { make, page } from './views/exercise.js';
import { line } from './views/ui.js';

const root = /** @type {HTMLElement} */ (document.getElementById('app'));
const VIEWS = { idag: today, kalender: calendar, trening: training, utvikling: progress };
const TABS = [['idag', 'Oversikt'], ['kalender', 'Kalender'], ['trening', 'Trening'], ['utvikling', 'Statistikk']];

/** @type {string} */ let shown = '';
/** @type {unknown} */ let warm = null;
/** @param {boolean} [all] */
function draw(all) {
  if (!S.ready) return;
  // Løpeformen regnes ut i en rolig stund, så den ikke forsinker den første turen som åpnes.
  if (warm !== S.log) { warm = S.log; setTimeout(() => A.vo2Of(), 500); }
  const m = mini(), layers = [list(), lifts(), vital(), detail(), logging(), template(), picker(), page(), make(), choose(), cardio(), sportPick(), sheets(), account(), watch(), pauseAsk(), intro(), install(), ask()], top = layers.reduce((a, l, i) => (l ? i : a), -1);
  // Fanene blir liggende når de er tegnet én gang, så det går fort å bytte.
  renderSlots(root, [...TABS.map(([k]) => ({ covered: top >= 0, html: k === S.tab ? VIEWS[/** @type {keyof typeof VIEWS} */ (k)]() : null })), { covered: top >= 0, html: `<div class="fade"></div>
  <nav aria-label="Hovedmeny">${TABS.map(([k, l]) => `<button data-act="tab:${k}" class="${k === S.tab ? 'on' : ''}"${k === S.tab ? ' aria-current="page"' : ''}>${line(M[/** @type {keyof typeof M} */ (k)], 24, 2.1)}${l}</button>`).join('')}</nav>${m}` }, ...layers.map((html, i) => ({ html, covered: i < top })), { html: S.error ? `<div class="error">${S.error}</div>` : '', alert: true }], all);
  root.classList.toggle('has-mini', !!m);
  if (shown !== S.tab) { shown = S.tab; const s = root.querySelector('.slot:not([hidden]) > .screen'); if (s?.scrollTop) s.scrollTop = 0; }
  holdStill(root.querySelector('.wk-v')); showWeek(root.querySelector('.wks'));
  back.follow();
  film.follow(root, S.look === 'film' && (!S.intro || S.intro.step === N.FILM), () => A.set({ look: 'muskler' }));
}

/** Uka med dagen som er valgt, vises når arket åpnes. Etterpå blar man selv. @type {WeakSet<Element>} */ const placed = new WeakSet();
/** @param {Element|null} el */
function showWeek(el) { if (!el || placed.has(el)) return; placed.add(el); const i = [...el.children].findIndex((w) => w.querySelector('.on')); el.scrollLeft = Math.max(0, i) * el.clientWidth; }

/** Er alt annet besvart og lukket, kommer spørsmålet om varselet. */
const next = () => { setTimeout(offerPauseAlert, 700); };
/** @type {Record<string, (...a: string[]) => void>} */
const ACT = {
  tab: A.go, 'pick-day': (day) => A.set({ day }), month: (n) => A.moveMonth(+n),
  dev: showDev, 'all-lifts': () => A.set({ allLifts: true }), 'all-history': () => A.set({ allHistory: true }), 'form-year': (n) => A.set({ formYear: +n }), 'run-period': (n) => A.set({ runPeriod: +n }), 'fetch-garmin': () => { sync.fetchGarmin(); },
  list: (type) => A.set({ list: { type, n: 40 } }), 'list-more': () => A.set({ list: S.list && { ...S.list, n: S.list.n + 40 } }), 'close-list': () => A.set({ list: null }), period: (p) => A.set({ period: +p }),
  vital: (k) => A.openVital(/** @type {NonNullable<typeof S.vital>} */ (k)), sick: () => A.set({ sickAsk: true }), 'sick-close': () => A.set({ sickAsk: false }), 'sick-set': (k) => A.fallSick(/** @type {'lett'|'feber'} */ (k)), 'sick-no': A.notSick, 'sick-well': A.getWell, 'close-vital': () => A.set({ vital: null }), 'vital-period': (n) => A.set({ vitalPeriod: +n, night: null }), night: (d) => A.set({ night: S.night === d ? null : d }),
  open: (detail) => A.set({ detail, muscleOn: null }), 'close-detail': () => A.set({ detail: null, muscleOn: null, lit: null }), 'muscle-on': (m) => A.set({ lit: null, muscleOn: S.muscleOn === m ? null : m }), 'muscle-week': (m) => A.set({ muscleWeek: S.muscleWeek === m ? null : m }), keep: A.openKeep,
  page: (page, look) => A.set({ page, more: null, allHistory: false, lookDir: 0, look: look === 'resultat' ? look : 'film' }), look: showLook, film: () => film.play(), 'page-close': () => A.set({ page: null, allHistory: false }), rename: (what, id) => A.openRename(/** @type {'workout'|'exercise'|'note'} */ (what), id), 'rename-close': () => A.set({ rename: null }), 'rename-save': A.saveRename,
  make: (id) => A.openMake(id || null, S.query), 'make-close': A.closeMake, 'make-save': A.saveMake, 'make-delete': A.deleteMake, 'make-muscle': A.makeMuscle, 'make-kind': (k) => A.editMake((m) => { m.kind = /** @type {typeof m.kind} */ (k); }), 'make-role': (role) => { if (S.make) A.set({ make: { ...S.make, role: /** @type {'main'|'help'} */ (role) } }); }, edit: A.editWorkout, delete: A.remove,
  begin: (id) => A.begin(id || null), expand: A.expand, minimize: A.minimize, skip: A.skipRest, 'rest-more': () => A.moreRest(30000), peek: () => A.set({ peek: !S.peek, exDir: 0 }), over: () => A.set({ over: true }), 'over-close': () => A.set({ over: false }), go: (i) => A.goExercise(+i), finish: () => A.finish(), discard: A.discard, 'close-draft': A.closeDraft,
  exercise: (i) => A.toggleExercise(+i), set: (i, j) => A.tapSet(+i, +j), done: (i, j) => { armSound(); const b = root.querySelector('.slot:not([aria-hidden]) .fx .main.big'), from = b && boxOf(b); A.completeSet(+i, +j); if (from) grow(root, from); }, more: (i) => A.showMore(+i), 'close-more': () => A.showMore(null), rest: (d) => A.stepRest(+d), 'warm-add': A.addWarmup, 'warm-drop': A.dropWarmup, swap: () => { A.swapExercise(); root.querySelector('.pick .chip.on')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }, move: (d) => A.moveExercise(+d), 'drop-exercise': A.dropWhole, pair: A.openPair, 'pair-pick': (i) => A.pickPair(+i), 'pair-list': () => { A.pairFromList(); root.querySelector('.pick .chip.on')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }, 'pair-close': () => A.set({ pair: null }), unpair: A.unpair, 'tpl-unpair': A.unpairTemplate, 'add-set': (i) => A.addSet(+i), 'rem-set': (i) => A.removeSet(+i),
  step: (f, i, j, d) => A.stepValue(/** @type {'kg'|'reps'} */ (f), +i, +j, +d),
  picker: A.showPicker, 'close-picker': () => A.set({ picking: false }), muscle: (muscle) => A.set({ muscle }), pick: A.pickExercise, favorite: A.toggleFavorite,
  'tpl-edit': (id) => A.openTemplate(id || null), 'tpl-close': A.closeTemplate, 'tpl-save': A.saveTemplate, 'tpl-delete': A.deleteTemplate, 'tpl-drop': (i) => A.dropExercise(+i), 'tpl-plan': (i, f, d) => A.stepPlan(+i, /** @type {'sets'|'reps'} */ (f), +d),
  lifts: () => A.set({ lifts: true }), 'lifts-close': () => A.set({ lifts: false }), own: A.openOwn, 'own-close': () => A.set({ own: null }), 'own-step': (f, d) => A.stepOwn(/** @type {'kg'|'reps'} */ (f), +d), 'own-save': A.saveOwn, 'own-drop': A.dropFavorite, rec: A.openRecord, 'rec-close': () => A.set({ rec: null }), 'rec-step': (f, d) => A.stepRecord(/** @type {'kg'|'reps'} */ (f), +d), 'rec-save': A.saveRecord, 'rec-drop': A.dropRecord,
  add: () => A.set({ adding: true }), 'close-add': () => A.set({ adding: false, addTo: null }), fill: A.openFill, 'fill-with': (v) => { if (S.addTo) A.fillWorkout(S.addTo, v || null); }, 'add-strength': (id) => A.addStrength(id || null), 'add-cardio': (t) => A.addCardio(t), 'form-step': (f, d) => A.stepForm(f, +d), 'form-more': A.moreForm,
  'close-form': () => A.set({ form: null, sporting: false }), sport: () => A.set({ sporting: true }), 'sport-close': () => A.set({ sporting: false }), 'sport-set': A.setSport, 'save-form': A.saveForm, account: U.open, 'account-close': U.close, 'account-view': (v) => U.show(/** @type {'login'|'signup'} */ (v)), avatar: U.setAvatar, 'log-out': U.logOut,
  calendar: showCal, 'add-on': A.addOn, 'plan-week': (n) => A.movePlan(+n), 'plan-add': (planAdd) => A.set({ planAdd }), 'plan-add-close': () => A.set({ planAdd: null }), 'plan-new': (type, id) => A.planNew(type, id), 'plan-edit': A.editPlan, 'plan-day': (d) => A.setPlanForm('date', d), 'plan-form-close': () => A.set({ planForm: null }), 'plan-save': A.savePlan, 'plan-drop': A.dropPlan, 'plan-copy': A.copyPlan,
  watch: W.open, 'watch-close': () => { W.close(); next(); }, 'watch-choose': W.choose, 'watch-pick': (b) => { W.pick(/** @type {W.Brand} */ (b)); next(); }, 'watch-step': (n) => W.step(+n), 'watch-join': W.authorize, 'watch-leave': W.disconnect, weather: (v) => { W.answerWeather(v === '1'); next(); }, 'fetch-watch': () => { if (S.server) sync.fetchGarmin(); else W.fetchNow(); },
  'install-skip': () => { A.skipInstall().then(W.check); },
  intro: N.open, 'intro-close': () => { N.close(); W.check(); next(); }, 'intro-later': () => { W.later(); N.close(); }, 'intro-signup': () => { N.close(); U.show('signup'); }, 'intro-watch': () => { N.close(); W.open(); }, 'intro-step': (n) => N.step(+n), 'intro-kg': (d) => N.kg(+d), 'intro-reps': (d) => N.reps(+d), 'intro-set': N.complete, 'intro-day': (i) => N.pickDay(+i), 'intro-plan': N.plan,
  'pause-alert': () => { togglePauseAlert(); }, 'pause-yes': () => { acceptPauseAlert(); }, 'pause-no': declinePauseAlert, yes: () => A.answer(true), no: () => A.answer(false),
};
const PARTS = ['styrke', 'lop', 'helse'];
/** Bytter mellom Styrke, Løping og Helse. Den nye delen kommer fra siden den ligger på, og vises fra toppen. @param {string} dev */
function showDev(dev) {
  if (dev === S.dev) return;
  A.set({ dev, devDir: Math.sign(PARTS.indexOf(dev) - PARTS.indexOf(S.dev)) }); const s = root.querySelector('.screen.dev'); if (s?.scrollTop) s.scrollTop = 0;
}
/** Bytter mellom Måned og Uke, og viser den nye fra toppen. @param {string} view */
function showCal(view) { A.showCalendar(view); const s = root.querySelector('.screen.cal-s'); if (s?.scrollTop) s.scrollTop = 0; }
/** Bytter mellom Resultat, Bevegelse og Muskler på øvelsessiden. @param {string} v */
function showLook(v) {
  if (v === S.look) return;
  const whole = v === 'resultat' || S.look === 'resultat';
  A.set({ look: v === 'film' || v === 'resultat' ? v : 'muskler', lookDir: whole ? (v === 'resultat' ? -1 : 1) : S.lookDir });
  // Står man lenger nede, rulles det opp, så man ser hva som ble byttet.
  const s = root.querySelector('.look-b')?.parentElement; if (s?.scrollTop) s.scrollTo({ top: 0, behavior: whole || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
/** Et sveip går til det neste eller forrige av ordene øverst, eller til neste øvelse under en økt. @param {number} n @param {HTMLElement} el */
function stepTo(n, el) {
  if (el.matches('.cal-b')) showCal(n > 0 ? 'uke' : 'maned');
  else if (el.matches('.dev-body')) { const to = PARTS[PARTS.indexOf(S.dev) + n]; if (to) showDev(to); }
  else if (el.matches('.look-b')) showLook(n < 0 ? 'resultat' : root.querySelectorAll('.page .look-w button')[1]?.getAttribute('data-act')?.split(':')[1] ?? 'muskler');
  else A.stepExercise(n);
}
/** Økten som ble åpnet fra en søyle på Oversikt eller en farget blokk. */ let fromBar = '';
/** @param {string} id */
const barOf = (id) => /** @type {HTMLElement|null} */ (id ? root.querySelector(`${S.list ? '.list .block' : S.tab === 'idag' ? '.slot:not([hidden]) > .screen .w7-b' : '.slot:not([hidden]) > .screen .block'}[data-act="open:${CSS.escape(id)}"]`) : null);
/** Ark og sider glir ut før de lukkes. @param {string} name @param {string[]} args @param {Element} [b] det som ble trykket på */
function act(name, args, b) {
  if (name === 'open') {
    const bar = b instanceof HTMLElement && b.matches('.w7-b, .block') ? b : null, from = bar && boxOf(bar), fig = bar?.querySelector('svg')?.getBoundingClientRect();
    fromBar = bar ? args[0] : ''; ACT.open(...args); if (bar && from) openBar(root, bar, from, fig); return;
  }
  const sheet = /** @type {HTMLElement|null} */ (root.querySelector(`[data-close="${CSS.escape(name)}"]`));
  const page = /** @type {HTMLElement|null} */ (root.querySelector(`[data-back="${CSS.escape([name, ...args].join(':'))}"]`) ?? root.querySelector(`[data-exit="${CSS.escape(name)}"]`));
  if (page && name === 'close-detail' && closeBar(root, page, barOf(S.detail === fromBar ? fromBar : ''), () => ACT[name](...args))) return;
  if (sheet) dismiss(sheet, () => ACT[name]());
  else if (page) leave(page, () => ACT[name](...args), { down: page.classList.contains('log') });
  else ACT[name]?.(...args);
}
listen(root, { close: (name) => ACT[name]?.(), back: (key) => { const [name, ...args] = key.split(':'); ACT[name]?.(...args); }, step: stepTo, turn: N.turn, slide: (n) => ACT.look(n > 0 ? 'muskler' : 'film'), repeat: (key) => { const [name, ...args] = key.split(':'); ACT[name]?.(...args); }, move: A.shiftPlan, sort: A.sortExercise });
// Trykk utenfor et ark er det samme som lukkeknappen. Er tastaturet oppe, lukker første trykk bare det, så det du har skrevet ikke går tapt.
let outside = false, early = false; // early: fingeren kom ned mens noe var på vei ut
root.addEventListener('pointerdown', (e) => { early = isLeaving(); outside = e.target instanceof HTMLElement && !!e.target.dataset.outside && !(document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement); });
root.addEventListener('click', (e) => {
  if (swallow(e)) return;
  // Et raskt trykk skal ikke gå tapt mens noe glir ut. Da gjelder det som ligger under.
  const moved = (early || isLeaving()) && e.detail !== 0; early = false; finishLeaving();
  const target = moved ? document.elementFromPoint(e.clientX, e.clientY) : e.target;
  if (!(target instanceof Element) || target.closest('.slot[aria-hidden]')) return;
  if (target instanceof HTMLElement && target.dataset.outside) {
    if (outside) act(target.dataset.outside, []); else if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    return;
  }
  const b = target.closest('[data-act]');
  if (!b || /** @type {HTMLButtonElement} */ (b).disabled) return;
  const [name, ...args] = (b.getAttribute('data-act') || '').split(':');
  act(name, args, b);
});
root.addEventListener('input', (e) => {
  const t = /** @type {HTMLInputElement} */ (e.target);
  if (t.hasAttribute('data-free')) return t.type === 'file' ? undefined : U.edited();
  const [name, a, b] = (t.dataset.input || '').split(':');
  if (name === 'kg' || name === 'reps') A.setValue(name, +a, +b, t.value);
  else if (name === 'own') A.setOwn(/** @type {'kg'|'reps'} */ (a), t.value);
  else if (name === 'rec') A.setRecord(/** @type {'kg'|'reps'|'date'} */ (a), t.value);
  else if (name === 'minutes') A.setMinutes(t.value);
  else if (name === 'tpl-name') A.nameTemplate(t.value);
  else if (name === 'make-name') A.editMake((m) => { m.name = t.value; });
  else if (name === 'rename') { if (S.rename) A.set({ rename: { ...S.rename, name: t.value } }); }
  else if (name === 'query') A.set({ query: t.value });
  else if (name === 'form') A.setForm(/** @type {'name'|'km'|'h'|'min'|'sec'|'up'|'date'} */ (a), t.value);
  else if (name === 'draft') A.setDraft(/** @type {'name'|'date'} */ (a), t.value);
  else if (name === 'plan') A.setPlanForm(/** @type {'name'|'detail'|'date'} */ (a), t.value);
  // Avvist dato: feltet settes tilbake.
  if (t.type === 'date') draw(true);
});
root.addEventListener('submit', (e) => { e.preventDefault(); const f = /** @type {HTMLFormElement} */ (e.target); if (f.hasAttribute('data-watch')) W.submitKey(new FormData(f)); else U.submit(new FormData(f)); });
root.addEventListener('change', (e) => { const t = e.target; if (t instanceof HTMLInputElement && t.hasAttribute('data-photo') && t.files?.[0]) U.photo(t.files[0]); });
// Åpnes et tallfelt, erstatter det første du skriver tallet som står der. Slik slipper vi iPhones blå markering.
/** @type {HTMLInputElement|null} */ let fresh = null;
root.addEventListener('focusout', () => { fresh = null; });
root.addEventListener('beforeinput', (e) => {
  const t = fresh; if (!t || e.target !== t || !e.cancelable) return;
  fresh = null;
  const add = e.inputType.startsWith('insert'); if (!add && !e.inputType.startsWith('delete')) return;
  if (add && !e.data) return;
  e.preventDefault(); t.value = add ? e.data || '' : ''; t.dispatchEvent(new Event('input', { bubbles: true }));
});
root.addEventListener('focusin', (e) => { const t = e.target; if (t instanceof HTMLInputElement && /^(kg|reps|minutes|own|rec:(kg|reps)|form:(km|h|min|sec|up))/.test(t.dataset.input || '')) { fresh = t; setTimeout(() => t.setSelectionRange(99, 99)); } });
root.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target instanceof HTMLInputElement && !e.target.form) e.target.blur(); });

// Klokka regnes alltid fra starttidspunktet.
let resting = false, second = 0;
const IDLE = 30 * 60000; // glemmes økten, skal ikke skjermen stå på
let checked = Date.now();
/** Står appen åpen over midnatt, byttes dagen med en gang. @param {number} now */
function newDay(now) { if (Math.abs(now - checked) < 20000) return; checked = now; if (S.ready && document.visibilityState === 'visible' && dateKey(now) !== S.today) A.wake(); }
setInterval(() => {
  const s = S.session, now = Date.now();
  if (now - second > 1000 || now < second) { second = now; keepAwake(!!s && now - Math.max(s.start, s.lastAt ?? 0) < IDLE); if (s) A.tick(); newDay(now); }
  if (!s) { resting = false; return; }
  const r = s.restUntil > now;
  document.querySelectorAll('[data-clock]').forEach((el) => { el.textContent = clock((now - s.start) / 1000); });
  document.querySelectorAll('[data-rest]').forEach((el) => { el.textContent = clock(Math.ceil((s.restUntil - now) / 1000)); });
  document.querySelectorAll('[data-rest-line]').forEach((el) => { /** @type {HTMLElement} */ (el).style.transform = `scaleX(${Math.max(0, Math.min(1, (s.restUntil - now) / (s.restMs || 90000)))})`; });
  // Pausen synker, og teksten i den holdes i ro.
  const left = r ? Math.max(0, Math.min(1, (s.restUntil - now) / (s.restMs || 90000))) : 0;
  document.querySelectorAll('[data-fall]').forEach((el) => { /** @type {HTMLElement} */ (el).style.transform = `translateY(${(1 - left) * 100}%)`; });
  document.querySelectorAll('[data-hold]').forEach((el) => { /** @type {HTMLElement} */ (el).style.transform = `translateY(${(left - 1) * 100}%)`; });
  if (resting && !r) { S.peek = false; if (s.restUntil && now - s.restUntil < 3000) chime(); draw(); }
  resting = r;
}, 250);

A.onChange(() => draw());
back.start((key) => { const [name, ...args] = key.split(':'); act(name, args); });
A.init().then(async () => { await W.start().catch(() => {}); await sync.start({ status: () => { draw(); if (sync.getStatus().phase === 'idle') { W.check(); offerPauseAlert(); } }, data: A.reload }); await startPauseAlert(); offerPauseAlert(); }).catch(() => {});

// Ny versjon tas i bruk når appen ligger i bakgrunnen, aldri mens den er i bruk.
if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller; let fresh = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { fresh = had; });
  const reg = navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => null);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { if (fresh && !((S.session?.restUntil ?? 0) > Date.now()) && !S.form && !S.make && !S.rename && !S.own && !S.rec && !S.account && !S.tpl && !S.planForm && !S.watchUi && !S.pauseAsk && !S.intro && !S.install) location.reload(); return; }
    A.wake(); reg.then((r) => r?.update().catch(() => {}));
  });
} else document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') A.wake(); });
