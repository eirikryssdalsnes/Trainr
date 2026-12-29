import test from 'node:test';
import assert from 'node:assert/strict';
import { gather, join, kept, mark, pairsIn, partnerOf, placeOf, shift, tidy, turn } from '../js/superset.js';
import { asTemplate, weightRecord } from '../js/calc.js';
import { EXERCISES, contrast, oppositeGroup } from '../js/data/program.js';

const ex = (id, n, pair, warm = 0) => ({ id, ...(pair ? { pair } : {}), sets: [...Array(warm).fill(0).map(() => ({ warm: true, done: false })), ...Array(n).fill(0).map(() => ({ done: false }))] });
const ids = (l) => l.map((e) => e.id).join('');
/** Går gjennom hele supersettet slik appen gjør det. */
function run(list, i = 0) {
  const out = [];
  for (let n = 0; n < 50; n++) { const j = list[i].sets.findIndex((s) => !s.done), t = turn(list, i, j); list[i].sets[j].done = true; out.push(list[i].id + (list[i].sets[j].warm ? 'v' : '') + (t?.rest ? '|' : '')); if (!t) break; i = t.to; }
  return out.join(' ');
}
test('supersett: annenhver øvelse, med pause når begge er gjort', () => {
  assert.equal(run([ex('A', 3, 1), ex('B', 3, 1)]), 'A B| A B| A B');
  assert.equal(run([ex('A', 2, 1), ex('B', 4, 1)]), 'A B| A B| B| B');
  assert.equal(run([ex('A', 4, 1), ex('B', 2, 1)]), 'A B| A B| A| A');
  assert.equal(run([ex('A', 2, 1), ex('B', 2, 1)], 1), 'B| A B| A');
});
test('oppvarmingen til begge gjøres først, med pause', () => {
  assert.equal(run([ex('A', 2, 1, 1), ex('B', 2, 1, 2)]), 'Av| Bv| Bv| A B| A B');
});
test('et rettet sett tar deg tilbake dit du var', () => {
  const l = [ex('A', 3, 1), ex('B', 3, 1)]; l[0].sets[1].done = true; // sett 1 i A rettes, og B står for tur
  assert.deepEqual(turn(l, 0, 0, true), { to: 1, rest: false });
  l[1].sets[0].done = l[1].sets[1].done = true; assert.deepEqual(turn(l, 0, 0, true), { to: 0, rest: false });
});
test('en øvelse alene følger ikke reglene for supersett', () => { assert.equal(turn([ex('A', 3), ex('B', 3)], 0, 0), null); });
test('to øvelser kobles, løses opp og flyttes samlet', () => {
  let l = [ex('A', 1), ex('B', 1), ex('C', 1), ex('D', 1)]; join(l, 0, 2);
  assert.equal(ids(l), 'ACBD'); assert.equal(partnerOf(l, 0), 1); assert.deepEqual([0, 1, 2].map((i) => placeOf(l, i)), [1, 2, 0]);
  l = shift(l, 1, 1); assert.equal(ids(l), 'BACD'); l = shift(l, 0, 1); assert.equal(ids(l), 'ACBD'); assert.equal(shift(l, 1, -1), null); assert.equal(shift(l, 3, 1), null);
  join(l, 2, 3); assert.equal(ids(shift(l, 0, 1)), 'BDAC'); join(l, 0, 0); assert.equal(l.length, 4);
  l.splice(1, 1); tidy(l); assert.equal(l[0].pair, undefined); assert.ok(l[1].pair);
});
test('i en fast økt holdes de to sammen når noe flyttes', () => {
  const p = [['a', 'b']];
  assert.deepEqual(gather(['a', 'x', 'b'], p, 'x'), ['a', 'b', 'x']);
  assert.deepEqual(gather(['b', 'x', 'a'], p, 'a'), ['x', 'a', 'b']);
  assert.deepEqual(gather(['b', 'x', 'a'], p, 'b'), ['a', 'b', 'x']);
  assert.deepEqual(gather(['b', 'a', 'x'], p, 'a'), ['b', 'a', 'x']);
  assert.deepEqual(kept(p, ['b', 'a']), [['b', 'a']]); assert.deepEqual(kept(p, ['a', 'x']), []); assert.deepEqual(kept(undefined, ['a']), []);
  assert.deepEqual(mark([ex('x', 1), ex('a', 1), ex('b', 1)], p).map((e) => e.pair), [undefined, 1, 1]);
});
test('en økt med supersett kan bli fast økt', () => {
  const s = (reps) => ({ kg: 50, reps }), l = [{ id: 'benk', pair: 1, sets: [s(8)] }, { id: 'roing', pair: 1, sets: [s(8)] }, { id: 'curl', sets: [s(8)] }];
  assert.deepEqual(pairsIn(l), [['benk', 'roing']]); assert.deepEqual(asTemplate(l).pairs, [['benk', 'roing']]); assert.equal('pairs' in asTemplate([l[2]]), false);
});
test('ny vektrekord', () => {
  const w = (date, ...kg) => ({ id: date, date, type: 'styrke', exercises: [{ id: 'benk', sets: kg.map((k) => ({ kg: k, reps: 5 })) }] }), log = [w('2026-12-01', 80, 75), w('2026-12-12', 80), w('2026-12-20', 70)];
  const at = (kg, today = [], own) => weightRecord(log, 'benk', '2026-12-29', kg, today, own);
  assert.deepEqual(at(82.5), { up: 2.5, date: '2026-12-12' });
  assert.equal(at(80), null); assert.equal(at(82.5, [82.5]), null); assert.deepEqual(at(85, [82.5]), { up: 5, date: '2026-12-12' });
  assert.equal(weightRecord(log, 'knebøy', '2026-12-29', 100, []), null);
  assert.equal(at(82.5, [], { kg: 90, reps: 5, date: '2026-12-21', at: 1 }), null);
  assert.equal(weightRecord([{ ...log[0], exercises: [{ id: 'benk', sets: [{ kg: 90, reps: 1, warm: true }] }] }], 'benk', '2026-12-29', 95, []), null);
});
test('motsatte muskler foreslås først', () => {
  const best = (id) => Object.keys(EXERCISES).filter((x) => x !== id && !EXERCISES[x].gone).sort((a, b) => contrast(id, b) - contrast(id, a)).slice(0, 5).map((x) => EXERCISES[x].muscle);
  assert.ok(best('benk').every((m) => m === 'Rygg' || m === 'Skuldre'), String(best('benk'))); assert.ok(contrast('legextension', 'legcurl') > contrast('legextension', 'beinpress'));
  assert.equal(oppositeGroup('benk'), 'Rygg'); assert.equal(oppositeGroup('finnes-ikke'), 'Favoritter');
});
