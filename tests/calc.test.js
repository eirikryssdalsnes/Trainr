import test from 'node:test';
import assert from 'node:assert/strict';
import { SESSION, WEEK, asTemplate, byTime, history, lastDone, lastResults, ownNow, planDone, previous, progressOf, runSum, runWeeks, muscleSets, setsFrom, suggest, tone, toneSteps, topSet, totals, trimPlan, workWeight, zoneSum, lapBars, lastWeek } from '../js/calc.js';
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`);
const w = (id, date, sets, more = {}) => ({ id, date, start: null, createdAt: 1, durationSec: 3600, type: 'styrke', km: null, exercises: sets ? [{ id: 'benk', sets }] : [], ...more });
const s = (kg, reps) => ({ kg, reps });

import { EXERCISES, MUSCLES, choices, exercise, likeness, matches, shortName, useMine, workOf } from '../js/data/program.js';
import { MUSCLE } from '../js/data/muscles.js';
import { BACK, FRONT } from '../js/data/body.js';
import { I } from '../js/data/icons.js';

test('forrige gang: siste økt på eller før datoen, og bare før økten som redigeres', () => {
  const log = [w('a', '2026-12-01', [s(70, 8)]), w('b', '2026-12-08', null), w('c', '2026-12-15', [s(75, 8)]), w('d', '2026-12-22', [s(80, 8)])];
  assert.equal(previous(log, 'benk', '2026-12-27').date, '2026-12-22');
  assert.equal(previous(log, 'benk', '2026-12-10').date, '2026-12-01');
  assert.equal(previous(log, 'benk', '2026-12-22', 'd').date, '2026-12-15');
  assert.equal(previous(log, 'benk', '2026-12-01', 'a'), null);
  assert.equal(previous(log, 'mark', '2026-12-27'), null);
});
test('to økter samme dag sorteres etter start', () => {
  const l = [w('sen', '2026-12-01', null, { start: 200 }), w('tidlig', '2026-12-01', null, { start: 100 }), w('før', '2026-11-30', null, { start: 900 })].sort(byTime);
  assert.deepEqual(l.map((x) => x.id), ['før', 'tidlig', 'sen']);
});
test('historikk og summer', () => {
  const [h] = history([w('a', '2026-12-01', [s(80, 8), s(85, 5)]), w('b', '2026-12-02', null)], 'benk');
  assert.equal(h.kg, 85);
  const t = totals([w('a', '', null, { durationSec: 90 }), w('b', '', null, { type: 'lop', km: 5.2, durationSec: 90 }), w('c', '', null, { type: 'annet', km: 14, durationSec: 0 })]);
  assert.deepEqual(t, { count: 3, minutes: 3, runKm: 5.2 });
});
test('oppvarming teller ikke', () => {
  const sets = [{ kg: 40, reps: 30, warm: true }, s(80, 8)];
  const h = history([w('a', '2026-12-01', sets), w('b', '2026-12-02', [sets[0]])], 'benk');
  assert.equal(h.length, 1); assert.equal(h[0].kg, 80); assert.equal(h[0].sets.length, 1);
});
test('løping: tempo er samlet tid delt på samlet distanse, og puls vektes etter tid', () => {
  const r = (date, km, durationSec, avgHr) => w(date, date, null, { type: 'lop', km, durationSec, avgHr });
  const log = [r('2026-12-14', 5, 1500, 150), r('2026-12-20', 10, 3600, 160), r('2026-12-21', 4, 1200), w('x', '2026-12-22', null, { type: 'annet', km: 9 }), r('2026-12-22', null, 900, 100)];
  const [a, b, c] = runWeeks(log, '2026-12-27', 3);
  assert.deepEqual([a.count, a.km, a.pace, a.hr], [0, 0, null, null]); assert.equal(a.from, '2026-12-07');
  assert.equal(b.km, 15); near(b.pace, 340); near(b.hr, (150 * 1500 + 160 * 3600) / 5100);
  assert.deepEqual([c.from, c.to, c.count, c.km, c.pace, c.hr], ['2026-12-21', '2026-12-27', 1, 4, 300, null]);
  assert.equal(runSum([]).pace, null);
});
test('ukeplan: hver økt teller for én plan, samme faste økt først', () => {
  const p = (id, type, templateId = null, date = '2026-12-22') => ({ id, date, type, templateId, name: id });
  const plan = [p('styrke', 'styrke'), p('bein', 'styrke', 'bein'), p('løp', 'lop'), p('feil dag', 'lop', null, '2026-12-23')];
  assert.deepEqual([...planDone(plan, [w('1', '2026-12-22', null, { templateId: 'bein' })])], ['bein']);
  assert.deepEqual([...planDone(plan, [w('1', '2026-12-22', null, { templateId: 'bein' }), w('2', '2026-12-22', null, { templateId: 'x' }), w('3', '2026-12-22', null, { type: 'lop' })])].sort(), ['bein', 'løp', 'styrke']);
  assert.equal(planDone(plan, []).size, 0);
});
test('ukeplanen holdes under grensen i databasen', () => {
  const list = Array.from({ length: 300 }, (_, i) => ({ id: String(i), date: i < 10 ? '2026-01-01' : i < 150 ? '2026-12-01' : '2026-12-29', type: 'lop', templateId: null, name: 'Løpetur', detail: 'ø'.repeat(80) })), out = trimPlan(list, '2026-12-27');
  assert.ok(new TextEncoder().encode(JSON.stringify(out)).length <= 18000); assert.equal(out.at(-1).id, '299'); assert.ok(!out.some((x) => +x.id < 10));
  assert.equal(trimPlan(list.slice(0, 20), '2026-12-27').length, 10);
});
test('pulssoner summeres bare for løpeturer som har dem', () => {
  const r = (zones, type = 'lop') => w('a', '2026-12-01', null, { type, gm: { zones } });
  assert.deepEqual(zoneSum([r([1, 2, 3, 4, 5]), r([10, 0, 0, 0, 0]), r([9, 9, 9, 9, 9], 'annet'), r(undefined), w('b', '2026-12-01', null, { type: 'lop' })]), [11, 2, 3, 4, 5]);
  assert.equal(zoneSum([r(undefined)]), null);
});

test('vekt lagt inn utenom øktene gjelder til øvelsen er trent igjen', () => {
  const own = { kg: 90, reps: 5, date: '2026-12-20', at: 2000 }, last = (/** @type {string} */ date, at = 1000) => ({ date, at });
  assert.equal(ownNow(null, own), own); assert.equal(ownNow(last('2026-12-19'), own), own); assert.equal(ownNow(last('2026-12-21', 1), own), null);
  assert.equal(ownNow(last('2026-12-20', 1000), own), own); assert.equal(ownNow(last('2026-12-20', 3000), own), null);
  assert.equal(ownNow(null, own, '2026-12-19'), null); assert.equal(ownNow(null, undefined), null);
});
test('tyngste sett, uten oppvarming', () => {
  assert.deepEqual(topSet([{ kg: 120, reps: 1, warm: true }, { kg: 80, reps: 8 }, { kg: 85, reps: 5 }, { kg: 85, reps: 6 }]), { kg: 85, reps: 6 }); assert.equal(topSet([]), undefined);
});

test('sett per muskel i en økt: helt sett for primære, halvt for sekundære, oppvarming teller ikke', () => {
  const ex = (/** @type {string} */ id, /** @type {number} */ n, warm = 0) => ({ id, sets: [...Array(warm).fill({ kg: 20, reps: 8, warm: true }), ...Array(n).fill({ kg: 50, reps: 8 })] });
  const list = [ex('benk', 4, 2), ex('nedtrekk', 3), ex('militar', 3), ex('hammer', 3)], sum = muscleSets(list, workOf);
  assert.deepEqual(sum, { bryst: 4, fremreskulder: 5, triceps: 3.5, bredrygg: 3, ovrerygg: 3, biceps: 4.5, underarm: 1.5, sideskulder: 3 });
  assert.deepEqual(setsFrom(list, workOf, 'triceps').map((x) => [x.id, x.sets, x.counts]), [['benk', 4, 2], ['militar', 3, 1.5]]);
  assert.deepEqual(setsFrom([ex('benk', 2), ex('benk', 2)], workOf, 'triceps'), [{ id: 'benk', sets: 4, counts: 2 }]);
  assert.deepEqual([0, 0.5, 1.5, 2, 3.5, 4, 9].map((n) => tone(n)), [0, 1, 1, 2, 2, 3, 3]); assert.deepEqual(muscleSets([ex('ukjent', 3)], workOf), {});
});
test('øvelseslista: sist gjort øverst, så det som ligner mest', () => {
  const log = /** @type {any} */ ([{ date: '2026-12-01', exercises: [{ id: 'flyes', sets: [{ kg: 5, reps: 8 }] }, { id: 'dips', sets: [{ kg: 0, reps: 8, warm: true }] }] }, { date: '2026-12-10', exercises: [{ id: 'skra', sets: [{ kg: 5, reps: 8 }] }] }]), done = lastDone(log);
  assert.deepEqual([...done], [['flyes', '2026-12-01'], ['skra', '2026-12-10']]);
  assert.deepEqual(suggest(['pullover', 'flyes', 'pecdeck', 'skra', 'brystpress'], done, (id) => likeness(id, 'benk')), ['skra', 'flyes', 'brystpress', 'pecdeck', 'pullover']);
  assert.deepEqual(suggest(['pullover', 'flyes', 'pecdeck'], new Map()), ['pullover', 'flyes', 'pecdeck']);
});
test('alle øvelser har muskler, råd og figur', () => {
  for (const [id, x] of Object.entries(EXERCISES)) {
    const w = workOf(id); assert.ok(w.main.length && I[id], id); assert.ok(x.gone || w.tip.length > 20, id); assert.ok(MUSCLES.includes(x.muscle), id);
    for (const m of [...w.main, ...w.help]) assert.ok(MUSCLE[m] && (FRONT[m] || BACK[m]), `${id} ${m}`); assert.ok(!w.main.some((m) => w.help.includes(m)), id);
  }
  assert.equal(choices().length, 111); assert.equal(Object.keys(EXERCISES).length, 112);
  // Tatt ut av lista, men gamle økter beholder navn og muskler.
  assert.ok(!choices().includes('pushupbred')); assert.equal(exercise('pushupbred').name, 'Brede armhevinger'); assert.deepEqual(workOf('pushupbred').main, ['bryst']);
});
test('søk: kroppshev gir pull-ups, og alle ordene må finnes', () => {
  const find = (/** @type {string} */ q) => choices().filter((id) => matches(id, q));
  assert.equal(find('hjemme').length, 20); for (const id of ['kneboyfri', 'gulvpress', 'pushup', 'planke']) assert.ok(find('hjemme').includes(id), id);
  assert.deepEqual(find('kneboy'), find('knebøy')); assert.ok(find('kneboy').includes('kneboy')); assert.deepEqual(find('tahev'), find('tåhev'));
  assert.deepEqual(find('kroppshev'), ['pullup', 'ringpull', 'chinup']); assert.deepEqual(find('kettlebell swing'), ['kbsving']); assert.deepEqual(find('brede armhevinger'), ['pushup']); assert.equal(find('').length, 111);
});
test('egne øvelser og egne navn', () => {
  useMine({ '*': {}, benk: { name: 'Flatbenk' }, 'egen-1': { make: { name: 'Sledepush', main: ['forside', 'sete'], help: ['legger'] } }, 'egen-2': { make: { name: 'Heng', kind: 'time', main: ['underarm'], help: [], gone: true } }, ukjent: { name: 'X' } });
  assert.equal(exercise('benk').name, 'Flatbenk'); assert.equal(exercise('benk').muscle, 'Bryst'); assert.ok(matches('benk', 'benkpress') && matches('benk', 'flatbenk')); assert.equal(shortName('benk'), 'Flatbenk');
  assert.equal(exercise('egen-1').muscle, 'Bein'); assert.equal(exercise('egen-1').kind, undefined); assert.deepEqual(muscleSets([{ id: 'egen-1', sets: [{ kg: 1, reps: 1 }] }], workOf), { forside: 1, sete: 1, legger: 0.5 });
  assert.ok(choices().includes('egen-1') && !choices().includes('egen-2') && !choices().includes('ukjent')); assert.equal(exercise('egen-2').kind, 'time');
  useMine({}); assert.equal(exercise('benk').name, 'Benkpress'); assert.equal(exercise('egen-1').name, 'egen-1');
});
test('en uke trenger flere sett enn en økt for å gi samme farge', () => {
  assert.deepEqual([3, 4, 9.5, 10].map((n) => tone(n, WEEK)), [1, 2, 2, 3]); assert.deepEqual([3, 4].map((n) => tone(n, SESSION)), [2, 3]); assert.equal(tone(0, WEEK), 0);
});
test('økt som er gjort, blir fast økt', () => {
  const s = (/** @type {number} */ reps, warm = false) => ({ kg: 50, reps, ...(warm ? { warm } : {}) });
  assert.deepEqual(asTemplate([{ id: 'nedtrekk', sets: [s(10), s(10), s(8)] }, { id: 'benk', sets: [s(8, true), s(6), s(8), s(8)] }, { id: 'curl', sets: [s(12, true)] }, { id: 'nedtrekk', sets: [s(8)] }]),
    { exercises: ['nedtrekk', 'benk'], plan: { nedtrekk: { sets: 4, reps: 10 }, benk: { sets: 3, reps: 8 } } });
  assert.deepEqual(asTemplate([]), { exercises: [], plan: {} });
});

test('de siste sju dagene: hver økt på sin dag, og i dag sist', () => {
  const w = (date, min, type = 'lop') => ({ date, durationSec: min * 60, type, km: type === 'lop' ? 5 : null, exercises: [] });
  const W = lastWeek([w('2026-12-22', 30), w('2026-12-23', 40), w('2026-12-29', 20), w('2026-12-29', 35, 'styrke'), w('2026-12-30', 50)], '2026-12-29');
  assert.deepEqual(W.days.map((d) => d.date), ['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29']);
  assert.deepEqual(W.days.map((d) => d.minutes), [40, 0, 0, 0, 0, 0, 55]); assert.equal(W.count, 3); assert.equal(W.minutes, 95); assert.equal(W.runKm, 10);
  assert.equal(lastWeek([], '2026-12-29').count, 0);
});
test('søylene til rundene følger farten, og pausen bestemmer ikke lengden', () => {
  assert.deepEqual(lapBars([[1, 300, 150], [1, 600, 140], [1, 400, null]]), [1, 0.5, 0.75]);
  const b = lapBars([[1, 300, 150], [0.05, 10, 140, 1], [0, 60, 120, 1]]); assert.equal(b[0], 1); assert.equal(b[1], 1); assert.equal(b[2], 0);
  assert.deepEqual(lapBars([]), []); assert.deepEqual(lapBars([[0.2, 100, 130, 1]]), [1]);
});

test('musklene lyser opp i rekkefølgen øvelsene ble gjort, og ender likt med figuren', () => {
  const sets = (n, warm = 0) => [...Array(warm).fill({ kg: 20, reps: 8, warm: true }), ...Array(n).fill({ kg: 50, reps: 8 })], ex = (id, n, warm) => ({ id, sets: sets(n, warm) });
  const list = [ex('benk', 3, 2), ex('skra', 3), ex('nedtrekk', 3), ex('ukjent', 3), ex('curl', 0, 2)], steps = toneSteps(list, workOf, SESSION);
  assert.equal(steps.length, 3); assert.deepEqual(steps[0], { bryst: 2, fremreskulder: 1, triceps: 1 }); assert.deepEqual(steps[1], { bryst: 3, fremreskulder: 2, triceps: 2 });
  assert.deepEqual(Object.assign({}, ...steps), Object.fromEntries(Object.entries(muscleSets(list, workOf)).map(([m, n]) => [m, tone(n)])));
  // En øvelse som ikke gir noen ny farge, gir ikke noe tomt steg.
  assert.equal(toneSteps([ex('benk', 9), ex('benk', 3)], workOf, SESSION).length, 1); assert.deepEqual(toneSteps([], workOf, SESSION), []);
});

test('siste resultat for hver øvelse, nyeste først', () => {
  const log = [w('a', '2026-12-01', [s(80, 8)]), { ...w('b', '2026-12-02', null), exercises: [{ id: 'hack', sets: [s(25, 10)] }, { id: 'curl', sets: [{ ...s(5, 10), warm: true }] }] }, w('c', '2026-12-03', [s(82.5, 6)])];
  assert.deepEqual(lastResults(log).map((r) => [r.id, r.date, r.sets[0].kg]), [['benk', '2026-12-03', 82.5], ['hack', '2026-12-02', 25]]);
});
test('arbeidsvekten er den flest sett ble gjort på, og den tyngste når det er likt', () => {
  assert.equal(workWeight([s(80, 8), s(80, 8), s(100, 3)]), 80); assert.equal(workWeight([s(60, 8), s(70, 8), s(80, 8)]), 80); assert.equal(workWeight([]), 0);
  const H = history([w('a', '2026-12-01', [s(60, 8), s(60, 7)]), w('b', '2026-12-02', [s(50, 12), s(50, 12), s(62.5, 5)])], 'benk');
  assert.deepEqual(progressOf(H), { heavy: true, marks: [{ date: '2026-12-01', v: 60, sets: [s(60, 8), s(60, 7)] }, { date: '2026-12-02', v: 50, sets: [s(50, 12), s(50, 12)] }] });
  assert.deepEqual(progressOf([]), { heavy: true, marks: [] });
});
test('kroppsvekt følger reps i alt, og vekten når den ble brukt sist', () => {
  const h = (date, sets) => ({ date, sets }), a = h('2026-12-01', [s(0, 12), s(0, 9)]), b = h('2026-12-02', [s(10, 5), s(0, 8), s(0, 8)]);
  assert.deepEqual(progressOf([b, a], 'body').marks.map((m) => m.v), [21, 21]);
  assert.deepEqual(progressOf([a, b], 'body'), { heavy: true, marks: [{ date: b.date, v: 10, sets: [s(10, 5)] }] });
  assert.equal(progressOf([h('2026-12-01', [s(0, 45), s(0, 60)])], 'time').marks[0].v, 105);
});
test('planlagt tennis får ikke hake av en skitur, men av tennis fra klokka', () => {
  const p = (id, name, sport) => ({ id, date: '2026-12-22', type: 'annet', templateId: null, name, sport }), o = (id, name, sport, more = {}) => w(id, '2026-12-22', null, { type: 'annet', name, sport, source: 'garmin', ...more });
  const plan = [p('tennis', 'Tennis', 'tennis')], ski = o('1', 'Oslo Langrenn', 'cross_country_skiing_ws');
  assert.equal(planDone(plan, [ski]).size, 0); assert.equal(planDone(plan, [ski, o('2', 'Asker Tennis', 'tennis_v2')]).size, 1);
  assert.equal(planDone([p('annet', 'Yoga', 'other')], [o('3', 'Asker Cardio', 'indoor_cardio')]).size, 1);
  assert.deepEqual([...planDone([p('annet', 'Yoga', 'other'), plan[0]], [o('4', 'Asker Tennis', 'tennis_v2')])], ['tennis']);
  assert.equal(planDone([p('gammel', 'Tennis')], [ski]).size, 0);
});
