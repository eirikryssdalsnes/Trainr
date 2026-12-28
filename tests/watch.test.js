import test from 'node:test';
import assert from 'node:assert/strict';
import { fromPolar, fromWhoop, idOf, mergeDays, planBrand, seconds } from '../js/watch/brands.js';
import { cleanKey, login, pull, setPause } from '../js/watch/garmin.js';
// Oppdiktede tall i samme form som svarene fra tjenestene.
setPause(0);
const polar = (more = {}) => ({ id: 'aQlC83', start_time: '2026-12-01T00:30:00', start_time_utc_offset: 60, duration: 'PT1H0M30.5S', distance: 10049, heart_rate: { average: 150, maximum: 171 }, sport: 'RUNNING', detailed_sport_info: 'RUNNING_ROAD', heart_rate_zones: [{ index: 1, 'in-zone': 'PT10M' }, { index: 5, 'in-zone': 'PT4S' }], ...more });
const whoop = (more = {}) => ({ id: 'ecfc6a15-4661-442f-a9a4-f160dd7afae8', start: '2026-12-01T23:30:00.000Z', end: '2026-12-02T00:30:00.000Z', timezone_offset: '+01:00', sport_name: 'running', score: { average_heart_rate: 140, max_heart_rate: 165, distance_meter: 8000.4, zone_durations: { zone_zero_milli: 1000, zone_one_milli: 60000, zone_five_milli: 2000 } }, ...more });
const NOW = Date.parse('2026-12-10T12:00:00Z');

test('varighet og id', () => {
  assert.equal(seconds('PT2H44M45S'), 9885); assert.equal(seconds('PT0.5S'), 0.5); assert.equal(seconds(null), 0);
  assert.equal(idOf('polar:a'), idOf('polar:a')); const ids = new Set(Array.from({ length: 5000 }, (_, i) => idOf('polar:' + i))); assert.equal(ids.size, 5000);
});
test('økt fra Polar får lokal dato, tid i soner og riktig type', () => {
  const [w] = planBrand(fromPolar({ exercises: [polar()] }, '2026-12-02').activities, [], 'polar', NOW);
  assert.deepEqual([w.date, w.localStart, w.start, w.type, w.name, w.km, w.durationSec, w.avgHr, w.maxHr, w.source], ['2026-12-01', '00:30', Date.parse('2026-11-30T23:30:00Z'), 'lop', 'Løpetur', 10.05, 3631, 150, 171, 'polar']);
  assert.deepEqual(w.gm.zones, [600, 0, 0, 0, 4]);
  assert.equal(planBrand(fromPolar({ exercises: [polar()] }, 'x').activities, [w], 'polar', NOW).length, 0, 'lagres ikke dobbelt');
  assert.equal(planBrand(fromPolar({ exercises: [polar()] }, 'x').activities, [{ id: w.id, deletedAt: 1, updatedAt: 1 }], 'polar', NOW).length, 0, 'slettet økt kommer ikke tilbake');
  const [k] = planBrand(fromPolar({ exercises: [polar({ detailed_sport_info: 'CROSS-COUNTRY_SKIING', distance: undefined, heart_rate: undefined, heart_rate_zones: undefined })] }, 'x').activities, [], 'polar', NOW);
  assert.deepEqual([k.type, k.name, k.km, k.avgHr, k.gm], ['annet', 'Ski', null, null, {}]);
});
test('styrke fra klokka slås sammen med den fra appen', () => {
  const m = { id: 'm', date: '2026-12-01', start: Date.parse('2026-11-30T23:35:00Z'), durationSec: 3000, type: 'styrke', source: 'manual', garminActivityId: null, exercises: [{ id: 'benk', sets: [{ kg: 80, reps: 8 }] }], updatedAt: 1 };
  const out = planBrand(fromPolar({ exercises: [polar({ detailed_sport_info: 'STRENGTH_TRAINING' })] }, 'x').activities, [m], 'polar', NOW);
  assert.equal(out.length, 2); assert.equal(out[0].source, 'manual'); assert.equal(out[0].exercises[0].sets[0].kg, 80); assert.equal(out[0].avgHr, 150); assert.equal(out[1].mergedInto, 'm');
});
test('søvn, HRV og VO2-maks fra Polar', () => {
  const { rows } = fromPolar({ sleep: { nights: [{ date: '2026-12-01', light_sleep: 13000, deep_sleep: 6000, rem_sleep: 5000, unrecognized_sleep_stage: 0, total_interruption_duration: 900, sleep_score: 81 }, { date: '2026-12-02' }] }, recharge: { recharges: [{ date: '2026-12-01', heart_rate_variability_avg: 44.6 }] }, physical: { created: '2026-12-01T10:00:00Z', 'vo2-max': 51 } }, '2026-12-02');
  assert.equal(rows.length, 1); const [r] = rows; assert.deepEqual([r.sleep_s, r.deep_s, r.awake_s, r.sleep_score, r.hrv, r.vo2max, r.stress], [24000, 6000, 900, 81, 45, 51, null]);
  assert.deepEqual(fromPolar({ exercises: null, sleep: null, recharge: null, physical: null }, 'x'), { activities: [], rows: [] });
});
test('WHOOP: lokal dato, soner, ferske økter venter, og blund teller ikke', () => {
  const d = fromWhoop({ workouts: [whoop(), whoop({ id: 'b', score: null, start: '2026-12-10T10:00:00Z', end: '2026-12-10T11:00:00Z' })],
    sleep: [{ id: 's1', start: '2026-12-01T22:00:00Z', end: '2026-12-02T05:30:00Z', timezone_offset: '+01:00', nap: false, score: { sleep_performance_percentage: 88.4, stage_summary: { total_light_sleep_time_milli: 12e6, total_slow_wave_sleep_time_milli: 6e6, total_rem_sleep_time_milli: 5e6, total_awake_time_milli: 1e6 } } }, { id: 's2', end: '2026-12-02T14:00:00Z', timezone_offset: '+01:00', nap: true, score: { stage_summary: { total_light_sleep_time_milli: 9e7 } } }, { id: 's3', end: '2026-12-03T05:00:00Z', nap: false, score: null }],
    recovery: [{ sleep_id: 's1', score: { resting_heart_rate: 52, hrv_rmssd_milli: 61.7 } }, { sleep_id: 'x', score: { resting_heart_rate: 1 } }] }, NOW);
  const out = planBrand(d.activities, [], 'whoop', NOW); assert.equal(out.length, 1);
  assert.deepEqual([out[0].date, out[0].localStart, out[0].km, out[0].source, out[0].gm.zones], ['2026-12-02', '00:30', 8, 'whoop', [60, 0, 0, 0, 2]]);
  assert.equal(d.rows.length, 1); const [r] = d.rows; assert.deepEqual([r.date, r.sleep_s, r.awake_s, r.sleep_score, r.resting_hr, r.hrv, r.vo2max], ['2026-12-02', 23000, 1000, 88, 52, 62, null]);
});
test('nye helsetall legges over gamle uten å slette noe', () => {
  const day = (date, v) => ({ date, sleep_s: null, hrv: null, ...v }), out = mergeDays([day('2025-01-01', { hrv: 1 }), day('2026-12-01', { sleep_s: 5, hrv: 40 })], [day('2026-12-01', { sleep_s: 6 }), day('2026-11-30', {})], '2026-01-01');
  assert.deepEqual(out, [day('2026-11-30', {}), day('2026-12-01', { sleep_s: 6, hrv: 40 })]);
});
test('nøkkelen ryddes, og annen tekst avvises', () => {
  const k = 'aB3-_.x=/+9'.repeat(4);
  for (const x of [k, ` ${k}\n`, k.slice(0, 9) + ' \n' + k.slice(9), k + '\u200b', `Authorization: ApiKey ${k}`, `"${k}"`, `curl -H "Authorization: ApiKey ${k}" https://x.y`]) assert.equal(cleanKey(x), k);
  assert.equal(cleanKey('hei'), null); assert.equal(cleanKey('æ'.repeat(40)), null); assert.equal(cleanKey(''), null);
});
/** Falsk Garmin. */
const fake = (over = {}) => { const log = [], enc = (s) => new TextEncoder().encode(s); return { log, request: async ({ path, headers }) => { log.push(path); const p = path.split('?')[0], b = over[p]; if (typeof b === 'number') return { status: b, body: enc('') }; if (p.endsWith('/token')) return { status: headers.Authorization === 'ApiKey riktig' ? 200 : 401, body: enc('tok') }; assert.equal(headers.Authorization, 'Bearer tok'); return { status: 200, body: enc(JSON.stringify(b ?? null)) }; } }; };
const memory = (list = []) => { const m = new Map(list.map((w) => [w.id, w])), s = { rows: [], done: false }; return { s, m, health: async (r) => { s.rows = r; }, workouts: async () => [...m.values()], save: async (l) => { for (const w of l) if (!m.has(w.id) || m.get(w.id).updatedAt < w.updatedAt) m.set(w.id, w); }, history: async () => { s.done = true; } }; };
const RUN = { activityId: 77, activityName: 'Test', startTimeGMT: '2026-12-09 10:00:00', startTimeLocal: '2026-12-09 11:00:00', duration: 1800, distance: 5000, averageHR: 150, activityType: { typeKey: 'running' } };
test('henter helse, økter og puls fra Garmin, også når klokka mangler HRV', async () => {
  const t0 = Date.parse('2026-12-09T10:00:00Z'), g = fake({ '/usersummary-service/v2/dailysummaries': { data: [{ calendarDate: '2026-12-09', stress: { avgLevel: 30 } }] }, '/activitylist-service/activities/search/activities': [RUN], '/hrv-service/hrv/daily/2026-11-30/2026-12-10': 404, '/wellness-service/wellness/dailyHeartRate': { heartRateValues: [[t0, 100], [t0 + 6e5, 150], [t0 + 12e5, 160]] }, '/download-service/files/activity/77': 404 }), st = memory();
  await pull(await login(g, 'riktig'), false, st, NOW);
  const [w] = st.m.values(); assert.equal(st.s.rows[0].stress, 30); assert.equal(st.s.done, true); assert.equal(st.m.size, 1); assert.equal(w.km, 5); assert.deepEqual(w.hr, [[0, 100], [600, 150], [1200, 160]]); assert.deepEqual(w.laps, []);
  const n = g.log.length; await pull(await login(g, 'riktig'), false, st, NOW); assert.equal(st.m.size, 1); assert.ok(!g.log.slice(n).some((p) => /dailyHeartRate|download/.test(p)), 'puls og runder hentes bare én gang');
});
test('feil nøkkel, for mange kall og feil hos Garmin skilles', async () => {
  await assert.rejects(login(fake(), 'feil'), { code: 'key' });
  await assert.rejects(login(fake({ '/personalapitoken-service/personal-api/personal-api-key/token': 500 }), 'riktig'), { code: 'service' });
  await assert.rejects(pull(await login(fake({ '/usersummary-service/v2/dailysummaries': 429 }), 'riktig'), false, memory(), NOW), { code: 'rate' });
});
