import test from 'node:test';
import assert from 'node:assert/strict';
import { hasSpeed, kmShown, movingSec, speed, upShown } from '../js/calc.js';
import { lesson, turned } from '../js/place.js';
import { addMetrics, lacksMetrics, metrics, needLaps, needTemp, isCourt, liftSport, skiWord, toWorkout, weatherUrl } from '../supabase/functions/garmin/map.js';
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
  assert.deepEqual(needLaps(L, 0).map((x) => x.id), ['1']); assert.deepEqual(needTemp(L).map((x) => x.id), ['1', '2']); assert.deepEqual(L.filter(lacksMetrics).map((x) => x.id), ['1', '2']);
  assert.deepEqual(metrics({ activityType: { typeKey: 'hiking' }, movingDuration: 2700.4, elevationLoss: 120.4, maxElevation: 801 }), { mv: 2700, down: 120, top: 801 }); assert.deepEqual(metrics({ activityType: { typeKey: 'tennis_v2' }, movingDuration: 2700 }), {});
  const out = addMetrics([{ activityId: 2, activityType: { typeKey: 'hiking' }, movingDuration: 2700 }], L); assert.deepEqual([out.length, out[0].gm.mv, out[0].updatedAt], [1, 2700, 2]); assert.ok(!lacksMetrics(out[0]));
});
test('distansen vises ikke i ballspill, og i alpint telles bare nedkjøringene', () => {
  for (const s of ['tennis_v2', 'squash', 'paddelball', 'padel', 'PADDLE_TENNIS', 'badminton', 'Tennis i Asker']) assert.ok(isCourt(s), s);
  for (const s of ['paddling', 'stand_up_paddleboarding', 'kayaking', 'soccer', 'golf', 'hiking', 'cycling', undefined]) assert.ok(!isCourt(s), String(s));
  for (const s of ['resort_skiing', 'resort_skiing_snowboarding_ws', 'DOWNHILL_SKIING', 'snowboarding', 'Alpint']) assert.ok(liftSport(s), s);
  for (const s of ['backcountry_skiing', 'backcountry_snowboarding', 'downhill_biking', 'cross_country_skiing_ws', 'skate_skiing_ws', undefined]) assert.ok(!liftSport(s), String(s));
  const g = (sport, more) => w(sport, { source: 'garmin', ...more });
  assert.equal(kmShown(g('squash')), null); assert.equal(kmShown(g('squash', { ownKm: 1 })), 5); assert.equal(kmShown(w('tennis', { source: 'manual' })), 5); assert.equal(kmShown(g('hiking')), 5); assert.equal(kmShown(g('running', { type: 'lop' })), 5);
  assert.equal(kmShown(g('resort_skiing')), null); assert.equal(kmShown(g('resort_skiing', { gm: { runKm: 3.2, elev: 900 } })), 3.2); assert.equal(upShown(g('resort_skiing', { gm: { elev: 900 } })), 0); assert.equal(upShown(g('hiking', { gm: { elev: 900 } })), 900);
});
test('alpint deles i heis og nedkjøringer', () => {
  const a = { activityId: 9, activityType: { typeKey: 'resort_skiing' }, startTimeGMT: '2026-01-02 10:00:00', startTimeLocal: '2026-01-02 11:00:00', duration: 3600, distance: 9000, elevationGain: 800, elevationLoss: 1000, maxSpeed: 12, splitSummaries: [{ splitType: 'SKI_LIFT_SPLIT', noOfSplits: 3, distance: 4000, maxSpeed: 12 }, { splitType: 'SKI_RUN_SPLIT', noOfSplits: 3, distance: 5004, elevationLoss: 990.4, maxSpeed: 10 }] };
  assert.deepEqual(metrics(a), { elev: 800, down: 990, runs: 3, runKm: 5, fast: 36 });
  assert.deepEqual(metrics({ ...a, splitSummaries: null }), { elev: 800, down: 1000, fast: 43 });
  const x = toWorkout(a, 1); assert.equal(kmShown(x), 5); assert.ok(!lacksMetrics(x));
  const [old] = addMetrics([a], [{ ...x, gm: { elev: 800 } }]); assert.equal(old.gm.runKm, 5); assert.ok(!lacksMetrics(old));
  // Høydemeter brukeren har rettet, blir stående.
  assert.equal(addMetrics([a], [{ ...x, gm: { elev: 750 } }])[0].gm.elev, 750);
});
test('temperaturen på fjellturer gjelder høyden midt på turen', () => {
  const a = { activityType: { typeKey: 'hiking' }, startLatitude: 60.44, startLongitude: 5.26, startTimeGMT: '2026-01-02 10:00:00', duration: 3600, minElevation: 210, maxElevation: 830 }, now = Date.UTC(2026, 0, 3);
  assert.ok(weatherUrl(a, now).url.endsWith('&elevation=500')); assert.ok(!weatherUrl({ ...a, activityType: { typeKey: 'running' } }, now).url.includes('elevation')); assert.ok(!weatherUrl({ ...a, maxElevation: null }, now).url.includes('elevation'));
});
