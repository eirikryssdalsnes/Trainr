import test from 'node:test';
import assert from 'node:assert/strict';
import { clashes, current, hardRun, heavyLegs, insight } from '../js/insight.js';
import { exercise } from '../js/data/program.js';
const s = (kg, reps) => ({ kg, reps });
const w = (id, date, sets, ex = 'kneboy') => ({ id, date, start: null, createdAt: 1, durationSec: 3600, type: 'styrke', km: null, source: 'manual', exercises: [{ id: ex, sets }] });
const say = (log) => insight(log[log.length - 1], log, exercise, null);

const run5 = (...kg) => kg.map((k, i) => w('r' + i, ['2026-10-01', '2026-10-10', '2026-10-20', '2026-10-30', '2026-11-10', '2026-11-20'][i], [].concat(k).map((x) => (typeof x === 'number' ? s(x, 8) : x))));
test('styrke: ingen setning ved første gang, lik økt eller vanlig framgang', () => {
  assert.equal(say(run5(80)), null); assert.equal(say(run5(80, 80)), null); assert.equal(say(run5(70, 72.5, 75, 77.5, 80, 82.5)), null); assert.equal(say(run5(80, 80, 82.5)), null);
});
test('styrke: vekten gikk opp etter å ha vært lik, eller har stått stille, og det sies én gang', () => {
  assert.equal(say(run5(80, 80, 80, 80, 80)), 'Du har ligget på 80 kg i knebøy de siste fem øktene.');
  assert.equal(say(run5(80, 80, 80, 80, 80, 80)), null);
  assert.equal(say(run5(80, 80, 80, 80, 82.5)), 'Du økte til 82,5 kg i knebøy etter fire økter på 80 kg.');
  assert.equal(say(run5(90, 80, 80, 80, 70)), null, 'lavere vekt er ikke noe å si noe om');
  assert.equal(say(run5([s(80, 6)], [s(80, 6)], [s(80, 7)], [s(80, 7)], [s(80, 8)])), null, 'flere reps på samme vekt er framgang');
});
test('styrke: ett tungt sett er ikke arbeidsvekten, og oppvarming teller ikke', () => {
  const day = [s(80, 8), s(80, 8), s(80, 8)];
  assert.equal(say(run5(day, day, day, [...day, s(100, 3)])), null);
  assert.equal(say(run5(day, day, day, [{ kg: 90, reps: 3, warm: true }, ...day])), null);
});
test('løpetur: bare når bakker og varme kostet noe, og aldri en gjetning om pulsen', () => {
  const r = { id: 'r', date: '2026-07-01', type: 'lop', km: 8, durationSec: 2640, avgHr: 150, exercises: [], gm: { gap: 320, temp: 26 } }, form = (v) => ({ look: () => ({ hills: 0, warm: 0, even: 330, off: 0, ...v }) });
  assert.equal(insight(r, [r], exercise, form({ hills: 5, warm: 9 })), null);
  assert.equal(insight(r, [r], exercise, form({ hills: 12, warm: 26, even: 292 })), 'Varmen og bakkene kostet deg rundt 40 sekunder per km. Uten dem ville tempoet vært rundt 4:52.');
  assert.equal(insight(r, [r], exercise, form({ warm: 24, even: 306 })), 'Varmen kostet deg rundt 25 sekunder per km. Uten den ville tempoet vært rundt 5:06.');
  assert.equal(insight(r, [r], exercise, form({ hills: 22, even: 308 })), 'Bakkene kostet deg rundt 20 sekunder per km. Uten dem ville tempoet vært rundt 5:08.');
  assert.equal(insight(r, [r], exercise, form({ off: 2.4 })), null);
  assert.equal(insight({ ...r, gm: { gap: 344, temp: 0 } }, [r], exercise, form({ hills: 5, off: 2.4 })), null);
  assert.equal(insight(r, [r], exercise, null), null);
});
test('høy puls nevnes bare når treningen viser hvorfor', () => {
  const lop = (date, km, more = {}) => ({ id: date, date, type: 'lop', km, durationSec: km * 340, avgHr: 150, exercises: [], gm: { gap: 338, temp: 0, load: 100 }, ...more }), form = (off, v) => ({ look: () => ({ hills: 2, warm: 0, even: 330, off, ...v }) });
  const day = (n) => new Date(Date.UTC(2026, 11, 31) - n * 864e5).toISOString().slice(0, 10), usual = Array.from({ length: 25 }, (_, i) => lop(day(203 - i * 7), 8)), w = lop('2026-12-31', 5);
  const tell = (log, off = 2, v) => insight(w, [...log, w], exercise, form(off, v));
  const low = [...usual, lop(day(15), 4), lop(day(1), 5)], even = [...usual, ...[22, 15, 8].map((n) => lop(day(n), 8))];
  assert.equal(tell(low), 'Pulsen var høyere enn den pleier i dette tempoet. Det er naturlig når du har løpt lite i det siste.');
  assert.equal(tell(usual), 'Pulsen var høyere enn den pleier i dette tempoet. Det er naturlig etter en lang pause fra løpingen.');
  assert.equal(tell(low, 1), null); assert.equal(tell(low, null), null); assert.equal(tell(low, -2), null);
  assert.equal(tell(even), null); // ingen tydelig grunn
  assert.equal(tell([lop(day(40), 8), lop(day(20), 2)]), null); // for kort historikk
  assert.equal(tell([...even, lop(day(1), 16)]), 'Pulsen var høyere enn den pleier i dette tempoet. Det er naturlig dagen etter en lang tur.');
  assert.equal(tell([...even, lop(day(1), 8, { gm: { load: 150 } })]), 'Pulsen var høyere enn den pleier i dette tempoet. Det er naturlig dagen etter en hard tur.');
  assert.equal(tell([...even, lop(day(1), 6)]), null); assert.equal(tell([...even, lop(day(2), 16)]), null);
  assert.match(tell(low, 2, { hills: 30 }), /^Bakkene/);
  const gaps = { ...w, laps: [[1, 300, 170], [0.2, 90, 130, 1]] }; assert.equal(insight(gaps, [...low, gaps], exercise, form(2)), null);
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
  assert.ok(!heavyLegs([{ id: 'tahev', sets: 6 }], exercise)); assert.ok(!heavyLegs([{ id: 'kneboyfri', sets: 6 }], exercise)); assert.ok(heavyLegs([{ id: 'mark', sets: 3 }, { id: 'utfall', sets: 2 }], exercise));
});

test('kommentaren vises bare de første dagene etter økten', () => {
  assert.deepEqual(['2026-12-29', '2026-12-28', '2026-12-27', '2026-12-26', '2026-12-01', '2026-12-30'].map((d) => current(d, '2026-12-29')), [true, true, true, false, false, false]);
});
test('styrke: ingen setning når øktene ligger for langt tilbake', () => {
  const gaps = (first) => [first, '2026-10-20', '2026-10-27', '2026-11-03', '2026-11-10'].map((d, i) => w('g' + i, d, [s(80, 8)]));
  assert.equal(say(gaps('2026-03-01')), null); assert.match(say(gaps('2026-10-01')) ?? '', /^Du har ligget/);
});
