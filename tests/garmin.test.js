import test from 'node:test';
import assert from 'node:assert/strict';
import { addMetrics, dailyRows, heartRate, lapsOf, metrics, needLaps, planWorkouts, recordId, toWorkout, typeOf, needTemp, tempAt, weatherUrl } from '../supabase/functions/garmin/map.js';
// Oppdiktede tall i samme form som svarene fra Garmin.
const act = (id, gmt, more = {}) => ({ activityId: id, activityName: 'Test', startTimeGMT: gmt, startTimeLocal: gmt.replace(/ (\d\d)/, (_, h) => ' ' + String(+h + 1).padStart(2, '0')), duration: 3600.4, distance: 10049, averageHR: 150, maxHR: 170, activityType: { typeKey: 'running' }, ...more });
const gym = (id, gmt) => act(id, gmt, { activityType: { typeKey: 'strength_training' }, distance: 0, averageHR: 110 });
const man = (id, more) => ({ id, date: '2026-12-01', start: null, durationSec: 3000, type: 'styrke', source: 'manual', garminActivityId: null, exercises: [{ id: 'benk', sets: [{ kg: 80, reps: 8 }] }], updatedAt: 1, ...more });

test('manglende verdier blir null, aldri 0', () => {
  const r = dailyRows({ days: [{ calendarDate: '2026-12-01', stress: { avgLevel: -1 }, heartRate: { restingValue: 50 }, bodyBattery: {} }, { calendarDate: '2026-12-02', stress: { avgLevel: -2 }, heartRate: {} }], sleep: [{ calendarDate: null, sleepTimeSeconds: null }] });
  assert.equal(r.length, 1); assert.equal(r[0].resting_hr, 50); assert.equal(r[0].sleep_s, null);
});
test('søvn, HRV og VO2 legges på riktig dato', () => {
  const [r] = dailyRows({ sleep: [{ calendarDate: '2026-12-01', sleepTimeSeconds: 27000, deepSleepSeconds: 5400, lightSleepSeconds: 16200, remSleepSeconds: 5400, awakeSleepSeconds: 0, sleepScores: { overall: { value: 82 } } }], hrv: [{ calendarDate: '2026-12-01', lastNightAvg: 61 }], vo2: [{ generic: { calendarDate: '2026-12-01', vo2MaxPreciseValue: 51.6, vo2MaxValue: 52 } }, { generic: null }] });
  assert.deepEqual([r.sleep_s, r.awake_s, r.sleep_score, r.hrv, r.vo2max], [27000, 0, 82, 61, 51.6]);
});
test('puls og pust i søvn', () => {
  const of = (more) => dailyRows({ sleep: [{ calendarDate: '2026-12-01', sleepTimeSeconds: 27000, ...more }] })[0];
  assert.deepEqual([of({ avgHeartRate: 52, averageRespirationValue: 13 }), of({ avgHeartRate: 0 })].map((r) => [r.sleep_hr, r.breath]), [[52, 13], [null, null]]);
});
test('vurderingen av natta tas med, og ugyldige deler utelates', () => {
  const [r] = dailyRows({ sleep: [{ calendarDate: '2026-12-01', sleepTimeSeconds: 25500, sleepScores: { overall: { value: 71 }, totalDuration: { qualifierKey: 'FAIR', optimalStart: 28800, optimalEnd: 28800 }, remPercentage: { value: 8, qualifierKey: 'POOR', optimalStart: 21, optimalEnd: 31 }, deepPercentage: { value: 20, qualifierKey: 'EXCELLENT', optimalStart: 16, optimalEnd: 33 }, stress: { qualifierKey: 'INVALID' }, awakeCount: { qualifierKey: 'FAIR' } } }] });
  assert.deepEqual(r.sleep_parts, { len: 'F-', deep: 'E', rem: 'P-', awake: 'F' });
  assert.equal(dailyRows({ sleep: [{ calendarDate: '2026-12-01', sleepTimeSeconds: 25500 }] })[0].sleep_parts, null);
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
test('tall om økten: det som mangler er borte, og en tom sone er 0', () => {
  assert.deepEqual(metrics({ elevationGain: 24.76, activityTrainingLoad: 98.7, averageRunningCadenceInStepsPerMinute: 155.2, trainingEffectLabel: 'TEMPO', hrTimeInZone_1: 22, hrTimeInZone_3: 100.6 }), { elev: 25, load: 99, cad: 155, effect: 'TEMPO', zones: [22, 0, 101, 0, 0] });
  assert.deepEqual(metrics({ elevationGain: null, activityTrainingLoad: 0, trainingEffectLabel: 'UNKNOWN' }), {});
});
test('eldre økter får tallene uten å overstyre det som er endret på telefonen', () => {
  const a = act(11, '2026-12-01 10:00:00', { activityTrainingLoad: 50 }), [{ gm, ...w }] = planWorkouts([a], [], 5);
  assert.equal(gm.load, 50);
  const [x] = addMetrics([a], [{ ...w, note: 'x' }]); assert.equal(x.gm.load, 50); assert.equal(x.note, 'x'); assert.equal(x.updatedAt, 6);
  assert.equal(addMetrics([a], [x]).length, 0); assert.equal(addMetrics([a], [{ id: w.id, deletedAt: 5, updatedAt: 5 }]).length, 0);
});
test('runder', () => {
  assert.deepEqual(lapsOf([{ m: 1000, s: 300.4, hr: 150, rest: false }, { m: 3, s: 2, hr: 150 }, { m: null, s: 60, hr: null, rest: true }]), [[1, 300, 150], [0, 60, null, 1]]);
  assert.deepEqual(lapsOf([{ m: 1000, s: 300, hr: 1 }]), []); assert.deepEqual(lapsOf([]), []);
  const r = (id, start, more) => ({ id, type: 'lop', garminActivityId: id, start, ...more });
  assert.deepEqual(needLaps([r('a', 10), r('b', 20), r('c', 5), r('d', 30, { laps: [] }), r('e', 30, { type: 'styrke' }), r('f', 40, { deletedAt: 1 })], 8).map((w) => w.id), ['b', 'a']);
});

test('bakkejustert tempo på løpeturer, og mølle merkes', () => {
  const a = { activityId: 5, activityType: { typeKey: 'running' }, avgGradeAdjustedSpeed: 3.2, movingDuration: 1790.4 };
  assert.equal(metrics(a).gap, 313); assert.equal(metrics({ activityType: { typeKey: 'running' } }).gap, null);
  assert.deepEqual(metrics({ activityType: { typeKey: 'treadmill_running' } }), { gap: null, mv: null, in: 1 });
  // Eldre turer får tallet, og beholder det de har. Etterpå letes det ikke igjen.
  const [w] = addMetrics([a], [{ id: 'x', type: 'lop', garminActivityId: '5', gm: { temp: 12 }, updatedAt: 1 }]);
  assert.deepEqual([w.gm.gap, w.gm.mv, w.gm.temp, w.updatedAt], [313, 1790, 12, 2]); assert.deepEqual(addMetrics([a], [w]), []);
});
test('været hentes for avrundet sted, midt i turen', () => {
  const a = { startTimeGMT: '2026-01-05 10:10:00', duration: 3600, startLatitude: 60.12345, startLongitude: 5.98765 }, q = weatherUrl(a, Date.UTC(2026, 11, 1));
  assert.match(q.url, /^https:\/\/archive-api\.open-meteo\.com\/v1\/archive\?latitude=60\.1&longitude=6\.0&start_date=2026-01-05&end_date=2026-01-05&/);
  assert.match(weatherUrl(a, Date.UTC(2026, 0, 6)).url, /api\.open-meteo\.com\/v1\/forecast/); assert.equal(weatherUrl({ startTimeGMT: a.startTimeGMT }, 0), null);
  const t = Array.from({ length: 24 }, (_, i) => i + 0.4); assert.equal(tempAt({ hourly: { temperature_2m: t } }, q.at), 11); assert.equal(tempAt({ hourly: { temperature_2m: [null] } }, 0), null); assert.equal(tempAt(null, 0), null);
  const w = { type: 'lop', garminActivityId: '1', gm: {} };
  assert.equal(needTemp([w, { ...w, gm: { temp: null } }, { ...w, gm: { in: 1 } }, { ...w, deletedAt: 1 }]).length, 1);
});
test('skritt, og null når de mangler', () => {
  const r = dailyRows({ days: [{ calendarDate: '2026-12-01', movement: { steps: { goal: 10000, value: 8476 } } }, { calendarDate: '2026-12-02', heartRate: { restingValue: 50 }, movement: { steps: { goal: 10000 } } }] });
  assert.deepEqual(r.map((x) => x.steps), [8476, null]);
});

test('økter med øvelser og sett er styrke, andre idretter er ikke det', () => {
  for (const k of ['strength_training', 'functional_training', 'circuit_training', 'crossfit', 'core', 'weightlifting', 'powerlifting']) assert.equal(typeOf(k), 'styrke', k);
  for (const k of ['tennis_v2', 'paddelball', 'squash', 'hiking', 'cross_country_skiing', 'hiit', 'yoga', 'cross_trainer', 'score', 'other', undefined]) assert.equal(typeOf(k), 'annet', String(k));
  for (const k of ['running', 'treadmill_running', 'trail_running']) assert.equal(typeOf(k), 'lop', k);
});
test('en klokkeøkt som har fått øvelser i appen, røres ikke og slås ikke sammen med en annen økt', () => {
  const g = gym(77, '2026-12-01 08:00:00'), w = { ...toWorkout(g, 1), exercises: [{ id: 'benk', sets: [{ kg: 80, reps: 8 }] }] };
  assert.deepEqual(planWorkouts([g], [w], 9), []); assert.deepEqual(planWorkouts([g], [w, man('m')], 9), []);
  assert.deepEqual(planWorkouts([act(78, '2026-12-01 12:00:00', { activityType: { typeKey: 'hiit' } })].slice(0, 1), [{ ...toWorkout(act(78, '2026-12-01 12:00:00', { activityType: { typeKey: 'hiit' } }), 1), type: 'styrke', exercises: w.exercises }], 9), []);
});
