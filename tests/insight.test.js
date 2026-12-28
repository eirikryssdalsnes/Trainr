import test from 'node:test';
import assert from 'node:assert/strict';
import { clashes, effort, effortSince, hardRun, heavyLegs, insight } from '../js/insight.js';
import { exercise } from '../js/data/program.js';
const s = (kg, reps, rir) => ({ kg, reps, ...(rir === undefined ? {} : { rir }) });
const w = (id, date, sets, ex = 'kneboy') => ({ id, date, start: null, createdAt: 1, durationSec: 3600, type: 'styrke', km: null, source: 'manual', exercises: [{ id: ex, sets }] });
const say = (log) => insight(log[log.length - 1], log, exercise, null);

test('lik innsats: samme vekt og reps, flere reps igjen', () => {
  assert.equal(effort([s(80, 8, 3), s(80, 8, 2)], [s(80, 8, 1), s(80, 8, 1)]).diff, 1.5);
  assert.equal(effort([s(80, 8, 2)], [s(80, 8, 1)]).clear, false); // ett sett og én rep er for lite
  assert.equal(effort([s(82.5, 8, 2)], [s(80, 8, 1)]), null); assert.equal(effort([s(80, 8)], [s(80, 8, 1)]), null);
});
test('4+ er en nedre grense og teller bare når retningen er sikker', () => {
  assert.equal(effort([s(80, 8, 4)], [s(80, 8, 4)]), null); assert.equal(effort([s(80, 6, 4)], [s(80, 8, 3)]), null);
  assert.equal(effort([s(80, 8, 4)], [s(80, 8, 1)]).diff, 3); assert.equal(effort([s(80, 8, 1)], [s(80, 8, 4)]).diff, -3);
});
test('i perioden sammenlignes siste økt med den eldste med samme vekt', () => {
  const log = [w('a', '2026-10-01', [s(80, 8, 0)]), w('b', '2026-11-01', [s(80, 8, 1)]), w('c', '2026-12-01', [s(80, 8, 3)])];
  assert.deepEqual([effortSince(log, 'kneboy', '2026-10-15').from, effortSince(log, 'kneboy', '2026-10-15').diff], ['2026-11-01', 2]);
  assert.equal(effortSince(log, 'kneboy', '2026-11-15'), null);
});
test('setning når framgangen ikke synes i tallene', () => {
  assert.equal(say([w('a', '2026-12-01', [s(80, 8, 1)]), w('b', '2026-12-08', [s(80, 8, 3)])]), 'Knebøy gikk lettere enn sist: 80 kg × 8 med 3 igjen, mot 1 igjen.');
  assert.equal(say([w('a', '2026-12-01', [s(80, 8, 3)]), w('b', '2026-12-08', [s(80, 8, 0)])]), 'Knebøy gikk tyngre enn sist: 80 kg × 8 med 0 igjen, mot 3 igjen.');
});
test('ingen setning ved første gang, lik økt eller vanlig framgang', () => {
  assert.equal(say([w('a', '2026-12-01', [s(80, 8)])]), null);
  assert.equal(say([w('a', '2026-12-01', [s(80, 8, 2)]), w('b', '2026-12-08', [s(80, 8, 2)])]), null);
  assert.equal(say([70, 72.5, 75, 77.5, 80, 82.5].map((kg, i) => w('x' + i, `2026-12-0${i + 1}`, [s(kg, 8)]))), null);
});
test('beste sett når det bryter en stillstand, og stillstand sies bare én gang', () => {
  const flat = ['2026-10-01', '2026-10-10', '2026-10-20', '2026-10-30', '2026-11-10'].map((d, i) => w('f' + i, d, [s(80, 8)]));
  assert.equal(say(flat), 'Ingen framgang i knebøy på fire økter. Beste er 80 kg × 8 fra 1. oktober.');
  assert.equal(say([...flat, w('g', '2026-11-20', [s(80, 8)])]), null);
  assert.equal(say([...flat, w('h', '2026-11-20', [s(85, 8)])]), 'Ditt beste sett i knebøy hittil: 85 kg × 8.');
});
test('beste siden sist: bare når det er lenge siden', () => {
  const log = [w('a', '2026-08-01', [s(100, 5)]), ...['2026-10-01', '2026-10-08', '2026-10-15'].map((d, i) => w('l' + i, d, [s(80, 5)])), w('z', '2026-12-01', [s(100, 5)])];
  assert.equal(say(log), 'Ditt beste sett i knebøy siden 1. august: 100 kg × 5.');
});
test('løpetur: bare når bakker og varme kostet noe, eller pulsen skilte seg klart ut', () => {
  const r = { id: 'r', date: '2026-07-01', type: 'lop', km: 8, durationSec: 2640, avgHr: 150, exercises: [], gm: { gap: 320, temp: 26 } }, form = (v) => ({ look: () => ({ hills: 0, warm: 0, even: 330, off: 0, ...v }) });
  assert.equal(insight(r, [r], exercise, form({ hills: 5, warm: 9 })), null);
  assert.equal(insight(r, [r], exercise, form({ hills: 12, warm: 26, even: 292 })), 'Varmen og bakkene kostet rundt 40 sekunder per km. På flat vei i 15 grader tilsvarer turen 4:52 per km.');
  assert.equal(insight(r, [r], exercise, form({ hills: 22, even: 308 })), 'Bakkene kostet rundt 20 sekunder per km. På flat vei tilsvarer turen 5:08 per km.');
  assert.match(insight(r, [r], exercise, form({ off: 2.4 })), /^Pulsen var klart høyere/);
  assert.equal(insight({ ...r, laps: [[1, 300, 170], [0.2, 90, 130, 1]] }, [r], exercise, form({ off: 2.4 })), null);
  assert.equal(insight(r, [r], exercise, null), null);
});
test('harde turer kjennes igjen på teksten', () => {
  for (const t of ['6 x 800 m', 'Intervaller', 'Terskel 3×10 min', 'tempo 5 km', 'rolig langtur', 'Bakkeløp', 'hard tur']) assert.ok(hardRun(t), t);
  for (const t of ['6 km rolig', 'Løpetur', 'rolig tempo', 'lett jogg 30 min', '']) assert.ok(!hardRun(t), t);
});
test('kollisjon: tung beinøkt dagen før en hard tur, planlagt eller gjort', () => {
  const p = (id, date, type, name) => ({ id, date, type, templateId: null, name }), legs = (x) => x.name === 'Bein';
  const plan = [p('a', '2026-12-28', 'styrke', 'Bein'), p('b', '2026-12-29', 'lop', 'Intervaller'), p('c', '2026-12-30', 'lop', 'Intervaller'), p('d', '2027-01-04', 'lop', 'Langtur')];
  assert.deepEqual([...clashes(plan, [], legs, exercise)], ['b']);
  assert.deepEqual([...clashes(plan, [w('x', '2027-01-03', Array(5).fill(s(80, 8)))], legs, exercise)], ['b', 'd']);
  assert.ok(!heavyLegs([{ id: 'tahev', sets: 6 }], exercise)); assert.ok(heavyLegs([{ id: 'mark', sets: 3 }, { id: 'utfall', sets: 2 }], exercise));
});
