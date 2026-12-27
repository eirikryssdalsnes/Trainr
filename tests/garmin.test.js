import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyRows, heartRate, planWorkouts, recordId, toWorkout, typeOf } from '../supabase/functions/garmin/map.js';
// Oppdiktede tall i samme form som svarene fra Garmin.
const act = (id, gmt, more = {}) => ({ activityId: id, activityName: 'Test', startTimeGMT: gmt, startTimeLocal: gmt.replace(/ (\d\d)/, (_, h) => ' ' + String(+h + 1).padStart(2, '0')), duration: 3600.4, distance: 10049, averageHR: 150, maxHR: 170, activityType: { typeKey: 'running' }, ...more });
const gym = (id, gmt) => act(id, gmt, { activityType: { typeKey: 'strength_training' }, distance: 0, averageHR: 110 });
const man = (id, more) => ({ id, date: '2026-12-01', start: null, durationSec: 3000, type: 'styrke', source: 'manual', garminActivityId: null, exercises: [{ id: 'benk', sets: [{ kg: 80, reps: 8 }] }], updatedAt: 1, ...more });

test('manglende verdier blir null, aldri 0', () => {
  const r = dailyRows({ days: [{ calendarDate: '2026-12-01', stress: { avgLevel: -1 }, heartRate: { restingValue: 50 }, bodyBattery: {} }, { calendarDate: '2026-12-02', stress: { avgLevel: -2 }, heartRate: {} }], sleep: [{ calendarDate: null, sleepTimeSeconds: null }] });
  assert.equal(r.length, 1); assert.equal(r[0].stress, null); assert.equal(r[0].resting_hr, 50); assert.equal(r[0].sleep_s, null);
});
test('søvn, HRV og VO2 legges på riktig dato', () => {
  const [r] = dailyRows({ sleep: [{ calendarDate: '2026-12-01', sleepTimeSeconds: 27000, deepSleepSeconds: 5400, lightSleepSeconds: 16200, remSleepSeconds: 5400, awakeSleepSeconds: 0, sleepScores: { overall: { value: 82 } } }], hrv: [{ calendarDate: '2026-12-01', lastNightAvg: 61 }], vo2: [{ generic: { calendarDate: '2026-12-01', vo2MaxPreciseValue: 51.6, vo2MaxValue: 52 } }, { generic: null }] });
  assert.deepEqual([r.sleep_s, r.awake_s, r.sleep_score, r.hrv, r.vo2max], [27000, 0, 82, 61, 51.6]);
});
test('aktivitet blir økt med lokal dato og km', () => {
  const w = toWorkout(act(12345678901, '2026-12-01 23:30:00'), 5);
  assert.deepEqual([w.date, w.localStart, w.type, w.km, w.durationSec, w.avgHr], ['2026-12-01', '24:30', 'lop', 10.05, 3600, 150]);
  assert.match(w.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/); assert.notEqual(recordId(12345678901), recordId(12345678902));
  assert.equal(typeOf('treadmill_running'), 'lop'); assert.equal(typeOf('cycling'), 'annet'); assert.equal(toWorkout(act(1, 'x'), 1), null);
});
test('ingenting lagres dobbelt, og slettede eller endrede økter røres ikke', () => {
  const a = act(11, '2026-12-01 10:00:00'), [w] = planWorkouts([a], [], 5);
  assert.equal(planWorkouts([a], [w], 6).length, 0); assert.equal(planWorkouts([a], [{ ...w, name: 'Endret' }], 6).length, 0);
  assert.equal(planWorkouts([a], [{ id: w.id, deletedAt: 5, updatedAt: 5 }], 6).length, 0);
});
test('styrke fra klokka slås sammen med overlappende manuell økt', () => {
  const g = gym(22, '2026-12-01 16:00:00'), m = man('m', { start: Date.parse('2026-12-01T16:05:00Z') }), out = planWorkouts([g], [m], 9);
  assert.equal(out.length, 2); assert.equal(out[0].id, 'm'); assert.equal(out[0].exercises[0].sets[0].kg, 80); assert.equal(out[0].avgHr, 110); assert.equal(out[0].durationSec, 3600); assert.equal(out[1].mergedInto, 'm');
  assert.equal(planWorkouts([g], out, 10).length, 0);
  assert.equal(planWorkouts([g], [{ id: 'm', deletedAt: 1, updatedAt: 1 }, out[1]], 10).length, 0, 'slettet sammenslått økt kommer ikke tilbake');
  assert.equal(planWorkouts([g], [m, out[1]], 10).length, 2, 'mistet kobling lages på nytt');
  const [first] = planWorkouts([g], [], 5); assert.equal(planWorkouts([g], [first, m], 9).length, 2, 'manuell økt som kom etterpå');
});
test('ingen sammenslåing uten overlapp eller når det er tvil', () => {
  const g = gym(33, '2026-12-01 16:00:00');
  assert.equal(planWorkouts([g], [man('m', { start: Date.parse('2026-12-01T08:00:00Z') })], 9)[0].source, 'garmin');
  assert.equal(planWorkouts([g], [man('a'), man('b')], 9)[0].source, 'garmin');
  assert.equal(planWorkouts([g], [man('a')], 9)[0].id, 'a');
  assert.equal(planWorkouts([act(34, '2026-12-01 16:00:00')], [man('a')], 9)[0].source, 'garmin');
});
test('pulsen klippes til økten', () => {
  const t = 1e12, day = { heartRateValueDescriptors: [{ index: 0, key: 'timestamp' }, { index: 1, key: 'heartrate' }], heartRateValues: [[t - 1000, 90], [t, 100], [t + 120000, null], [t + 240000, 140], [t + 360000, 150], [t + 9e6, 80]] };
  assert.deepEqual(heartRate(day, t, 600), [[0, 100], [240, 140], [360, 150]]); assert.equal(heartRate(null, t, 600), null);
});
