import test from 'node:test';
import assert from 'node:assert/strict';
import { comparable, flatPace, runForm } from '../js/form.js';
// Oppdiktede turer. Tempo = grunntempo × puls × varme, med bakker lagt på.
let n = 0;
const run = (date, base, { hr = 150, temp = 10, climb = 0, km = 8, noise = 0 } = {}) => {
  const flat = base * Math.exp(-0.007 * (hr - 150) + 0.01 * Math.max(0, temp - 15) + noise);
  return { id: `r${n++}`, date, type: 'lop', km, start: 1, createdAt: 1, durationSec: Math.round((flat + climb) * km), avgHr: hr, exercises: [], gm: { gap: Math.round(flat), elev: climb * 5, temp } };
};
const quarter = (y, m, base, more = {}) => Array.from({ length: 10 }, (_, i) => run(`${y}-${m}-${String(i * 2 + 1).padStart(2, '0')}`, base, { hr: 140 + (i * 7) % 21, temp: 5 + (i * 11) % 23, ...more }));

test('finner formen når puls, bakker og varme er ulike', () => {
  const f = runForm([...quarter(2025, '02', 330), ...quarter(2025, '08', 310, { temp: 25, climb: 20 }), ...quarter(2026, '02', 300)]);
  assert.deepEqual(f.periods.map((p) => p.key), ['2025-1', '2025-3', '2026-1']);
  [330, 310, 300].map((v) => v * Math.exp(-0.007 * (f.hr - 150))).forEach((v, i) => assert.ok(Math.abs(f.periods[i].pace - v) < 2, `${f.periods[i].pace} ≠ ${v}`));
  const c = f.change(f.periods[0], f.periods[2]); assert.ok(c.d < -20 && c.sure);
  assert.ok(f.flat && f.weather); assert.equal(f.km, 8);
});
test('liten forskjell er ikke en tydelig endring', () => {
  const f = runForm([...quarter(2025, '02', 330), ...quarter(2025, '05', 329)]);
  assert.equal(f.change(f.periods[0], f.periods[1]).sure, false);
});
test('få turer: ingen form, og perioder med under seks turer vises ikke', () => {
  assert.equal(runForm([]), null); assert.equal(runForm(quarter(2025, '02', 330).slice(0, 5)), null);
  assert.deepEqual(runForm([...quarter(2025, '02', 330), ...quarter(2025, '05', 320).slice(0, 5)]).periods.map((p) => p.key), ['2025-1']);
});
test('uten vær og bakker regnes det likevel, men det sies ikke at det er justert', () => {
  const f = runForm(quarter(2025, '02', 330).map((w) => ({ ...w, gm: undefined })));
  assert.equal(f.flat, false); assert.equal(f.weather, false); assert.equal(f.periods.length, 1);
});
test('mølle, korte turer og turer uten puls er ikke med', () => {
  const w = run('2025-02-01', 330);
  assert.ok(comparable(w));
  for (const x of [{ gm: { in: 1 } }, { avgHr: null }, { km: 1 }, { type: 'annet' }, { km: null }]) assert.ok(!comparable({ ...w, ...x }));
});
test('flatt tempo: fra klokka, ellers anslått fra høydemeter, ellers som det er', () => {
  const w = { durationSec: 3300, km: 10 };
  assert.deepEqual(flatPace({ ...w, gm: { gap: 320, elev: 100 } }), { v: 320, flat: true });
  assert.deepEqual(flatPace({ ...w, gm: { gap: null, elev: 100 } }), { v: 323, flat: true });
  assert.deepEqual(flatPace(w), { v: 330, flat: false });
});
