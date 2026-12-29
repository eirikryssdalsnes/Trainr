import test from 'node:test';
import assert from 'node:assert/strict';
import { runForm } from '../js/form.js';
import { capacityAt, cost, estimates, fiveK, raceTime, restPulse, share, topPulse } from '../js/vo2.js';
const MAX = 195, REST = 50, day = (n) => new Date(Date.UTC(2026, 0, 1) + n * 864e5).toISOString().slice(0, 10);
/** Farten (m/min) en løper med dette opptaket holder ved en gitt puls. */
const speed = (vo2, hr) => { const need = 3.5 + (vo2 - 3.5) * (hr - REST) / (MAX - REST); let v = 100; while (cost(v) < need) v += 0.1; return v; };
let n = 0;
const run = (d, vo2, hr, km = 8, more = {}) => { const pace = 60000 / speed(vo2, hr); return { id: 'v' + n++, date: day(d), start: d, createdAt: d, type: 'lop', km, durationSec: Math.round(pace * km), avgHr: hr, maxHr: hr + 15, exercises: [], gm: { gap: Math.round(pace), temp: 10 }, ...more }; };
const race = (d, vo2, m) => { const s = raceTime(vo2, m); return { ...run(d, vo2, 180), km: m / 1000, durationSec: Math.round(s), avgHr: 181, maxHr: MAX, gm: { gap: Math.round(s / m * 1000), temp: 10 } }; };
const peak = () => [race(0, 45, 5000), race(1, 45, 5000), race(2, 45, 5000)].map((w) => ({ ...w, km: 1 })); // korte, så de bare gir makspuls
const rows = Array.from({ length: 30 }, (_, i) => ({ resting_hr: i % 6 ? REST : 66 }));
const easy = (from, count, vo2) => Array.from({ length: count }, (_, i) => run(from + i * 4, vo2, 140 + (i * 7) % 26));
const est = (log) => estimates(log, rows, runForm(log));

test('formlene gir kjente tider', () => {
  // Daniels' tabell: VDOT 50 gir 19:57 på 5 km og 41:21 på 10 km. VDOT 40 gir 24:08.
  assert.ok(Math.abs(raceTime(50, 5000) - 1197) < 4); assert.ok(Math.abs(raceTime(50, 10000) - 2481) < 6); assert.ok(Math.abs(raceTime(40, 5000) - 1448) < 5);
  assert.ok(share(5) > share(60)); assert.ok(cost(250) > cost(200));
});
test('makspuls tåler én feilmåling, og hvilepuls tåler dager uten klokka', () => {
  assert.equal(topPulse([...Array(25)].map((_, i) => ({ type: 'lop', maxHr: i === 3 ? 214 : 170 + i }))), 193);
  assert.equal(topPulse([]), null); assert.equal(restPulse(rows), REST); assert.equal(restPulse([]), 58);
});
test('finner opptaket fra vanlige turer', () => {
  for (const v of [38, 48, 58]) { const l = est([...peak(), ...easy(5, 30, v)]), e = capacityAt(l, day(125)); assert.ok(Math.abs(e.v - v) < 3, `${e.v} ≠ ${v}`); }
});
test('en hard tur trekker estimatet mot det den viser, og gjør det sikrere', () => {
  const log = [...peak(), ...easy(5, 20, 46)], before = capacityAt(est(log), day(90)), after = capacityAt(est([...log, race(90, 50, 10000)]), day(90));
  assert.ok(after.v > before.v + 0.5 && after.v < 51); assert.ok(after.sd < before.sd);
});
test('følger med når formen blir bedre', () => {
  const l = est([...peak(), ...easy(5, 25, 44), ...easy(110, 25, 50)]); assert.ok(capacityAt(l, day(210)).v - capacityAt(l, day(105)).v > 3);
});
test('uten nok turer, eller lenge siden sist, vises ingenting', () => {
  assert.equal(capacityAt(est([...peak(), ...easy(5, 3, 48)]), day(20)), null); assert.deepEqual(estimates([], [], null), []);
  const l = est([...peak(), ...easy(5, 20, 48)]); assert.equal(fiveK(l, day(85)), null, 'vanlige turer er ikke nok til 5 km');
  const h = est([...peak(), ...easy(5, 20, 48), race(88, 48, 10000), ...easy(92, 5, 48)]); assert.equal(fiveK(h, day(110)).date, day(88)); assert.equal(fiveK(h, day(110)).time, fiveK(h, day(90)).time); assert.equal(fiveK(h, day(87)), null); assert.equal(fiveK(h, day(88 + 121)), null);
  assert.ok(capacityAt(l, day(120)).sd > capacityAt(l, day(82)).sd);
});
test('5 km er i samsvar med opptaket, og varme holdes utenfor', () => {
  const log = [...peak(), ...easy(5, 20, 48), race(88, 48, 10000)], f = fiveK(est(log), day(90)); assert.ok(Math.abs(f.time - raceTime(48, 5000)) < 25, String(f.time)); assert.ok(f.off > 5 && f.off < 60);
});
