import test from 'node:test';
import assert from 'node:assert/strict';
import { bestOneRm, byTime, epley, history, previous, setsVolume, totals, volume } from '../js/calc.js';
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`);
const w = (id, date, sets, more = {}) => ({ id, date, start: null, createdAt: 1, durationSec: 3600, type: 'styrke', km: null, exercises: sets ? [{ id: 'benk', sets }] : [], ...more });
const s = (kg, reps) => ({ kg, reps });

test('volum er summen av kg × reps', () => {
  assert.equal(setsVolume([s(80, 8), s(80, 8), s(80, 7)]), 1840);
  assert.equal(setsVolume([s(82.5, 5)]), 412.5);
  assert.equal(volume([{ id: 'a', sets: [s(100, 6)] }, { id: 'b', sets: [s(0, 12), s(20, 10)] }]), 800);
  assert.equal(volume([]), 0);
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
