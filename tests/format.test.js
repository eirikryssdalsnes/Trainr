import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clock, esc, num, parse, setsText } from '../js/format.js';
import { source } from '../tools/build-sw.mjs';
import { EXERCISES, TEMPLATES } from '../js/data/program.js';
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
test('navn kan ikke bli til kode', () => assert.equal(esc('<b>"'), '&#60;b&#62;&#34;'));
test('alle øvelser i faste økter finnes og har ikon', () => { for (const id of [...TEMPLATES.flatMap((t) => t.exercises), ...Object.keys(EXERCISES)]) assert.ok(EXERCISES[id] && I[id], id); });
test('sw.js er oppdatert', () => assert.equal(readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), source));
