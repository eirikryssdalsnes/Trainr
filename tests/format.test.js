import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clock, esc, num, parse, setsText } from '../js/format.js';
import { source } from '../tools/build-sw.mjs';
import { EXERCISES, MUSCLES, mostlyLegs } from '../js/data/program.js';
import { I } from '../js/data/icons.js';

test('tall på norsk', () => {
  assert.equal(num(82.5), '82,5'); assert.equal(num(2480), '2\u00a0480'); assert.equal(num(1234567.25), '1\u00a0234\u00a0567,25');
  assert.equal(num(81.25), '81,25'); assert.equal(num(0), '0'); assert.equal(num(999.6, 0), '1\u00a0000'); assert.equal(num(-5), '−5');
});
test('tall skrevet for hånd', () => {
  assert.equal(parse('82,5'), 82.5); assert.equal(parse('82.5'), 82.5); assert.equal(parse('1 000'), 1000); assert.equal(parse('80,'), 80); assert.equal(parse(0), 0);
  for (const v of ['', ' ', 'abc', '-5', '1,2,3', null, undefined, NaN, ',']) assert.equal(parse(v), null);
});
test('klokke og sett', () => {
  assert.equal(clock(754), '12:34'); assert.equal(clock(3723), '1:02:03'); assert.equal(clock(-1), '0:00'); assert.equal(clock(59.9), '0:59');
  assert.equal(setsText([{ kg: 80, reps: 8 }, { kg: 82.5, reps: 7 }]), '80–82,5 kg × 8, 7');
});
test('kroppsvekt og tid vises uten kg', () => {
  const a = [{ kg: 0, reps: 12 }, { kg: 0, reps: 10 }];
  assert.equal(setsText(a, 'body'), '12, 10 reps'); assert.equal(setsText(a, 'time'), '12, 10 sek'); assert.equal(setsText([{ kg: 10, reps: 8 }], 'body'), '+10 kg × 8');
  assert.equal(setsText([{ kg: 0, reps: 12 }, { kg: 2.5, reps: 8 }], 'body'), '12, 8 (+2,5 kg)');
});
test('øvelsene er gyldige, uten like navn eller ikoner', () => {
  const all = Object.entries(EXERCISES), uniq = (l) => assert.equal(new Set(l).size, l.length);
  uniq(all.map(([, x]) => x.name)); uniq(all.map(([id]) => JSON.stringify(I[id])));
  for (const [id, x] of all) assert.ok(MUSCLES.includes(x.muscle) && x.sets > 0 && x.reps > 0 && (x.kind === 'time' || x.step > 0), id);
  assert.equal(all.filter(([, x]) => x.favorite).length, 19);
});
test('navn kan ikke bli til kode', () => assert.equal(esc('<b>"'), '&#60;b&#62;&#34;'));
test('alle øvelser har ikon', () => { for (const id of Object.keys(EXERCISES)) assert.ok(I[id], id); });
test('sw.js er oppdatert', () => assert.equal(readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), source));
test('beinøkter kjennes igjen på øvelsene', () => {
  assert.ok(mostlyLegs(['kneboy', 'legcurl', 'benk'])); assert.ok(!mostlyLegs(['kneboy', 'benk'])); assert.ok(!mostlyLegs(['benk', 'nedtrekk'])); assert.ok(!mostlyLegs([]));
});
