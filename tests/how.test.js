import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { FILMS } from '../js/data/film.js';
import { STEPS } from '../js/data/how.js';
import { WORK } from '../js/data/muscles.js';
import { EXERCISES } from '../js/data/program.js';

test('alle øvelsene har tre steg og et råd', () => {
  for (const [id, x] of Object.entries(EXERCISES)) {
    if (x.gone) continue;
    assert.equal(STEPS[id]?.length, 3, id); assert.ok(WORK[id].tip, id);
    for (const t of [...STEPS[id], WORK[id].tip]) { assert.equal(t, t.trim(), id); assert.match(t, /^[A-ZÆØÅ].*\.$/, id); assert.ok(!/ {2}/.test(t), id); }
    for (const t of STEPS[id]) assert.ok(t.length <= 95, `${id}: ${t}`);
  }
  for (const id of Object.keys(STEPS)) assert.ok(EXERCISES[id], id);
});
test('filmene finnes, er små, og har riktig versjon', () => {
  for (const [id, v] of Object.entries(FILMS)) {
    assert.ok(EXERCISES[id], id); const h = createHash('sha256');
    for (const e of ['mp4', 'jpg']) { const f = `film/${id}.${e}`; assert.ok(existsSync(f), f); const b = readFileSync(f); assert.ok(b.length < 200000, f); h.update(b); }
    assert.equal(v, h.digest('hex').slice(0, 8), id);
  }
  assert.equal(readdirSync('film').length, Object.keys(FILMS).length * 2);
  assert.ok(!readFileSync('sw.js', 'utf8').includes('.mp4'), 'filmene skal ikke hentes før de vises');
});
