import test from 'node:test';
import assert from 'node:assert/strict';
import { hasSpeed, movingSec, speed } from '../js/calc.js';
import { lesson, turned } from '../js/place.js';
import { addMetrics, lacksMetrics, metrics, needLaps, needTemp, skiWord } from '../supabase/functions/garmin/map.js';
const w = (sport, more = {}) => ({ type: 'annet', km: 5, durationSec: 3600, sport, name: '', ...more });

test('langrenn og skøyting kjennes igjen fra alle klokkene', () => {
  for (const s of ['cross_country_skiing_ws', 'CROSS-COUNTRY_SKIING', 'cross country skiing', 'Classic XC skiing', 'Langrenn']) assert.equal(skiWord(s), 'Langrenn', s);
  for (const s of ['skate_skiing_ws', 'Freestyle XC skiing', 'CROSS-COUNTRY_SKIING_FREESTYLE', 'Skøyteski']) assert.equal(skiWord(s), 'Skøyteski', s);
  for (const s of ['resort_skiing', 'backcountry_skiing', 'skating', 'ice_skating', 'FREESTYLE_ROLLER_SKIING', 'biathlon', 'hiking', 'tennis_v2', undefined, null]) assert.equal(skiWord(s), null, String(s));
});
test('fart vises på langrenn, rulleski og gange, ikke på ballspill og alpint', () => {
  for (const s of ['walking', 'casual_walking', 'hiking', 'skate_skiing_ws', 'roller_skiing', 'nordic_walking']) assert.ok(hasSpeed(w(s)), s);
  for (const s of ['tennis_v2', 'squash', 'paddelball', 'golf', 'resort_skiing', 'backcountry_skiing', 'cycling', 'lap_swimming', 'soccer']) assert.ok(!hasSpeed(w(s)), s);
  for (const n of ['Langrenn', 'Gåtur', 'Fjelltur']) assert.ok(hasSpeed(w(undefined, { name: n })), n);
  for (const n of ['Annet', 'Tennis i Asker', 'Sykkeltur']) assert.ok(!hasSpeed(w(undefined, { name: n })), n);
  assert.ok(!hasSpeed(w('tennis_v2', { name: 'Gåtur' }))); assert.ok(!hasSpeed(w('walking', { km: null }))); assert.ok(!hasSpeed(w('running', { type: 'lop' })));
});
test('farten regnes uten pauser', () => {
  assert.equal(speed(w('hiking')), 5); assert.equal(speed(w('hiking', { gm: { mv: 2400 } })), 7.5);
  for (const mv of [null, 0, 60, 3600, 9000]) assert.equal(movingSec(w('hiking', { gm: { mv } })), 3600, String(mv));
});
test('alle variantene av navnet blir Langrenn eller Skøyteski', () => {
  for (const n of ['Oslo Langrenn', 'Oslo Ski', 'Oslo Langrenn Klassisk', 'Oslo Klassisk langrenn', 'Oslo Cross Country Skiing', 'Oslo Cross Country Classic Skiing', 'Oslo XC Skiing', 'Oslo Langrenn (klassisk)']) assert.equal(turned(n, {}, 'Langrenn'), 'Langrenn i Oslo', n);
  for (const n of ['Oslo Skøyteski', 'Oslo Skate Skiing', 'Oslo Langrenn Skøyting', 'Oslo XC Skate Skiing']) assert.equal(turned(n, {}, 'Skøyteski'), 'Skøyteski i Oslo', n);
  assert.equal(turned('Sjusjøen Langrenn', {}, 'Langrenn'), 'Langrenn på Sjusjøen'); assert.equal(turned('Ski Langrenn', {}, 'Langrenn'), 'Langrenn i Ski'); assert.equal(turned('Mo i Rana Langrenn', {}, 'Langrenn'), 'Langrenn i Mo i Rana');
  for (const n of ['Langrenn', 'Cross Country Skiing', 'Ski']) assert.equal(turned(n, {}, 'Langrenn'), 'Langrenn', n);
  // Det noen har skrevet selv, står som det er.
  for (const n of ['Birken 2027', 'Rolig langrenn', 'Tur med Ola', 'Langrenn i Oslo']) assert.equal(turned(n, {}, 'Langrenn'), n, n);
  assert.deepEqual(lesson('Hemsedal Cross Country Skiing', 'Langrenn på Hemsedal', 'Langrenn'), { place: 'hemsedal', word: 'på' });
  assert.equal(turned('Hakuba Goryu Ski'), 'Ski i Hakuba Goryu');
});
test('langrenn får runder, temperatur og tid i bevegelse, og gåturer får tid i bevegelse', () => {
  const r = (id, sport, more) => ({ id, type: 'annet', sport, garminActivityId: id, start: 10, gm: {}, updatedAt: 1, ...more }), L = [r('1', 'skate_skiing_ws'), r('2', 'hiking'), r('3', 'tennis_v2')];
  assert.deepEqual(needLaps(L, 0).map((x) => x.id), ['1']); assert.deepEqual(needTemp(L).map((x) => x.id), ['1']); assert.deepEqual(L.filter(lacksMetrics).map((x) => x.id), ['1', '2']);
  assert.deepEqual(metrics({ activityType: { typeKey: 'hiking' }, movingDuration: 2700.4 }), { mv: 2700 }); assert.deepEqual(metrics({ activityType: { typeKey: 'tennis_v2' }, movingDuration: 2700 }), {});
  const out = addMetrics([{ activityId: 2, activityType: { typeKey: 'hiking' }, movingDuration: 2700 }], L); assert.deepEqual([out.length, out[0].gm.mv, out[0].updatedAt], [1, 2700, 2]); assert.ok(!lacksMetrics(out[0]));
});
