import test from 'node:test';
import assert from 'node:assert/strict';
import { bestOneRm, byTime, epley, history, ownNow, perWeek, planDone, previous, runSum, runWeeks, setsPerMuscle, setsVolume, topSet, totals, trimPlan, zoneSum } from '../js/calc.js';
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`);
const w = (id, date, sets, more = {}) => ({ id, date, start: null, createdAt: 1, durationSec: 3600, type: 'styrke', km: null, exercises: sets ? [{ id: 'benk', sets }] : [], ...more });
const s = (kg, reps) => ({ kg, reps });

test('volum er summen av kg × reps', () => {
  assert.equal(setsVolume([s(80, 8), s(80, 8), s(80, 7)]), 1840);
  assert.equal(setsVolume([s(82.5, 5)]), 412.5);
});
test('beregnet 1RM følger Epley og bruker høyeste sett', () => {
  near(epley(90, 10), 120); near(epley(80, 8), 80 * 38 / 30); assert.equal(epley(80, 0), 0);
  near(bestOneRm([s(100, 1), s(80, 12), s(90, 5)]), 112);
  assert.equal(bestOneRm([]), 0);
});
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
  assert.equal(h.kg, 85); assert.equal(h.vol, 1065); near(h.rm, Math.max(80 * 38 / 30, 85 * 35 / 30));
  const t = totals([w('a', '', null, { durationSec: 90 }), w('b', '', null, { type: 'lop', km: 5.2, durationSec: 90 }), w('c', '', null, { type: 'annet', km: 14, durationSec: 0 })]);
  assert.deepEqual(t, { count: 3, minutes: 3, runKm: 5.2 });
});
test('oppvarming teller ikke', () => {
  const sets = [{ kg: 40, reps: 30, warm: true }, s(80, 8)];
  assert.equal(setsVolume(sets), 640); near(bestOneRm(sets), 80 * 38 / 30);
  const h = history([w('a', '2026-12-01', sets), w('b', '2026-12-02', [sets[0]])], 'benk');
  assert.equal(h.length, 1); assert.equal(h[0].kg, 80); assert.equal(h[0].sets.length, 1);
  assert.deepEqual(setsPerMuscle([w('a', '2026-12-01', sets), w('b', '2026-12-08', [s(80, 8), s(80, 8)]), w('c', '2026-12-09', [s(1, 1)])], () => 'Bryst', '2026-12-01', '2026-12-08'), { Bryst: 3 });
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
test('trend per uke: fire hele uker mot de fire før', () => {
  const run = (/** @type {string} */ date, km = 10) => /** @type {any} */ ({ date, type: 'lop', km }), km = (/** @type {any} */ w) => w.km, T = '2026-12-28';
  assert.deepEqual(perWeek([run('2026-10-01'), run('2026-11-10'), run('2026-12-01'), run('2026-12-28')], T, km), { v: 5, dir: 1 });
  assert.deepEqual(perWeek([run('2026-10-01'), run('2026-11-10', 21), run('2026-12-05', 20)], T, km), { v: 5, dir: 0 });
  assert.deepEqual(perWeek([run('2026-12-05', 20)], T, km), { v: 5, dir: 0 }); assert.deepEqual(perWeek([], T, km), { v: 0, dir: 0 });
});
