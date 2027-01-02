import test from 'node:test';
import assert from 'node:assert/strict';
import { fromPolar, fromPolar4, fromWhoop, polarDays, idOf, mergeDays, planBrand, polarDetails, polarId, POLAR_SPORTS, seconds } from '../js/watch/brands.js';
import { cleanKey, login, pull, setPause, temps } from '../js/watch/garmin.js';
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
  const [w] = planBrand(fromPolar({ exercises: [polar()] }).activities, [], 'polar', NOW);
  assert.deepEqual([w.date, w.localStart, w.start, w.type, w.name, w.km, w.durationSec, w.avgHr, w.maxHr, w.source], ['2026-12-01', '00:30', Date.parse('2026-11-30T23:30:00Z'), 'lop', 'Løpetur', 10.05, 3631, 150, 171, 'polar']);
  assert.deepEqual(w.gm.zones, [600, 0, 0, 0, 4]);
  assert.equal(planBrand(fromPolar({ exercises: [polar()] }).activities, [w], 'polar', NOW).length, 0, 'lagres ikke dobbelt');
  assert.equal(planBrand(fromPolar({ exercises: [polar()] }).activities, [{ id: w.id, deletedAt: 1, updatedAt: 1 }], 'polar', NOW).length, 0, 'slettet økt kommer ikke tilbake');
  const [k] = planBrand(fromPolar({ exercises: [polar({ detailed_sport_info: 'CROSS-COUNTRY_SKIING', distance: undefined, heart_rate: undefined, heart_rate_zones: undefined })] }).activities, [], 'polar', NOW);
  assert.deepEqual([k.type, k.name, k.km, k.avgHr, k.gm], ['annet', 'Ski', null, null, { mv: null }]);
});
test('styrke fra klokka slås sammen med den fra appen', () => {
  const m = { id: 'm', date: '2026-12-01', start: Date.parse('2026-11-30T23:35:00Z'), durationSec: 3000, type: 'styrke', source: 'manual', garminActivityId: null, exercises: [{ id: 'benk', sets: [{ kg: 80, reps: 8 }] }], updatedAt: 1 };
  const out = planBrand(fromPolar({ exercises: [polar({ detailed_sport_info: 'STRENGTH_TRAINING' })] }).activities, [m], 'polar', NOW);
  assert.equal(out.length, 2); assert.equal(out[0].source, 'manual'); assert.equal(out[0].exercises[0].sets[0].kg, 80); assert.equal(out[0].avgHr, 150); assert.equal(out[1].mergedInto, 'm');
});
test('søvn, HRV og målt hvilepuls fra Polar', () => {
  const { rows } = fromPolar({ sleep: { nights: [{ date: '2026-12-01', light_sleep: 13000, deep_sleep: 6000, rem_sleep: 5000, unrecognized_sleep_stage: 0, total_interruption_duration: 900, sleep_score: 81 }, { date: '2026-12-02' }] }, recharge: { recharges: [{ date: '2026-12-01', heart_rate_variability_avg: 44.6, heart_rate_avg: 48.4, breathing_rate_avg: 14.1 }] } });
  assert.equal(rows.length, 1); const [r] = rows; assert.deepEqual([r.date, r.sleep_s, r.deep_s, r.awake_s, r.sleep_score, r.hrv, r.resting_hr, r.vo2max], ['2026-12-01', 24000, 6000, 900, 81, 45, 48, null]);
  assert.equal(r.breath, 14.1);
  assert.deepEqual(fromPolar({ exercises: null, sleep: null, recharge: null }), { activities: [], rows: [] });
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
  const t0 = Date.parse('2026-12-09T10:00:00Z'), g = fake({ '/usersummary-service/v2/dailysummaries': { data: [{ calendarDate: '2026-12-09', movement: { steps: { value: 30 } } }] }, '/activitylist-service/activities/search/activities': [RUN], '/hrv-service/hrv/daily/2026-11-30/2026-12-10': 404, '/wellness-service/wellness/dailyHeartRate': { heartRateValues: [[t0, 100], [t0 + 6e5, 150], [t0 + 12e5, 160]] }, '/download-service/files/activity/77': 404 }), st = memory();
  await pull(await login(g, 'riktig'), false, st, NOW);
  const [w] = st.m.values(); assert.equal(st.s.rows[0].steps, 30); assert.equal(st.s.done, true); assert.equal(st.m.size, 1); assert.equal(w.km, 5); assert.deepEqual(w.hr, [[0, 100], [600, 150], [1200, 160]]); assert.deepEqual(w.laps, []);
  const n = g.log.length; await pull(await login(g, 'riktig'), false, st, NOW); assert.equal(st.m.size, 1); assert.ok(!g.log.slice(n).some((p) => /dailyHeartRate|download/.test(p)), 'puls og runder hentes bare én gang');
  await pull(await login(g, 'riktig'), false, { ...st, year: true }, NOW); assert.ok(g.log.some((p) => /dailysummaries\?startDate=2025-12-1/.test(p)), 'eldre skritt hentes én gang');
  g.log.length = 0; await pull(await login(g, 'riktig'), false, { ...st, nights: true }, NOW); assert.equal(g.log.filter((p) => /dailySleepSummariesByDate/.test(p)).length, 3, 'eldre puls i søvn hentes én gang');
});
test('feil nøkkel, for mange kall og feil hos Garmin skilles', async () => {
  await assert.rejects(login(fake(), 'feil'), { code: 'key' });
  await assert.rejects(login(fake({ '/personalapitoken-service/personal-api/personal-api-key/token': 500 }), 'riktig'), { code: 'service' });
  await assert.rejects(pull(await login(fake({ '/usersummary-service/v2/dailysummaries': 429 }), 'riktig'), false, memory(), NOW), { code: 'rate' });
});

/** En Polar-økt med målinger hvert femte sekund: 3 m/s, opp bakken først og så flatt. */
const measured = (climb = 60) => { const n = 361, t = (type, f) => ({ 'recording-rate': 5, 'sample-type': String(type), data: Array.from({ length: n }, (_, i) => f(i)).join(',') }); return polar({ samples: [t(0, (i) => (i === 3 ? 0 : 120 + Math.min(40, i))), t(3, (i) => (100 + Math.min(1, i / 180) * climb + (i % 2) * 0.3).toFixed(1)), t(8, () => 164), t(10, (i) => i * 15)], place: [60.4, 5.3] }); };
test('målingene gjennom en Polar-økt gir høydemeter, bakkejustert tempo, kadens, puls og sted', () => {
  const { more, curve } = polarDetails(measured());
  assert.ok(Math.abs(more.elevationGain - 60) < 4, String(more.elevationGain)); assert.equal(more.averageRunningCadenceInStepsPerMinute, 164); assert.deepEqual([more.startLatitude, more.startLongitude], [60.4, 5.3]);
  assert.ok(Math.abs(more.avgGradeAdjustedSpeed - 3.19) < 0.03, String(more.avgGradeAdjustedSpeed)); // 2,2 % stigning halve turen
  assert.ok(curve.length > 50 && curve.length < 80); assert.ok(curve.every(([, b]) => b > 0));
  const flat = polarDetails(measured(0)).more; assert.equal(flat.elevationGain, 0); assert.ok(Math.abs(flat.avgGradeAdjustedSpeed - 3) < 0.05);
  assert.deepEqual(polarDetails(polar()), { more: {}, curve: [] }); assert.deepEqual(polarDetails(polar({ samples: [{ 'recording-rate': 5, 'sample-type': '3', data: 'NULL,NULL' }], place: null })), { more: {}, curve: [] });
  const [w] = planBrand(fromPolar({ exercises: [measured()] }).activities, [], 'polar', NOW); assert.equal(w.id, polarId('aQlC83')); assert.ok(Math.abs(w.gm.gap - 313) < 4); assert.ok(!JSON.stringify(w).includes('60.4'), 'stedet lagres ikke på økten');
});
test('været hentes bare for turer med sted, fire om gangen, og stopper ved feil', async () => {
  const mk = (i, more = {}) => ({ id: 'w' + i, type: 'lop', garminActivityId: String(i), start: i, gm: { gap: 300 }, updatedAt: 1, ...more }), acts = [1, 2, 3, 4, 5, 6].map((i) => ({ activityId: i, startTimeGMT: '2026-11-01 10:00:00', duration: 1800, ...(i === 6 ? {} : { startLatitude: 60.44, startLongitude: 5.31 }) }));
  const saved = new Map(), save = async (l) => { for (const w of l) saved.set(w.id, w); }; let now = 0, most = 0; const urls = [];
  await temps(acts, [1, 2, 3, 4, 5, 6].map((i) => mk(i)), async ({ url }) => { urls.push(url); most = Math.max(most, ++now); await new Promise((ok) => setTimeout(ok, 1)); now--; return 21; }, save, NOW);
  assert.equal(saved.size, 6); assert.equal(saved.get('w1').gm.temp, 21); assert.equal(saved.get('w1').gm.gap, 300); assert.equal(saved.get('w6').gm.temp, null); assert.ok(most <= 4); assert.ok(urls.every((u) => u.includes('latitude=60.4&longitude=5.3&') && !u.includes('60.44')));
  saved.clear(); let calls = 0; await temps(acts, [1, 2, 3, 4, 5].map((i) => mk(i)), async () => { calls++; throw new Error('nede'); }, save, NOW); assert.equal(saved.size, 0); assert.equal(calls, 4);
});
test('uten samtykke spørres det ikke om været, og med samtykke hentes eldre turer én gang', async () => {
  const over = { '/activitylist-service/activities/search/activities': [{ ...RUN, startLatitude: 60.44, startLongitude: 5.31, avgGradeAdjustedSpeed: 3 }] }, st = memory(); let asked = 0;
  await pull(await login(fake(over), 'riktig'), true, st, NOW); assert.equal([...st.m.values()][0].gm.temp, undefined);
  await pull(await login(fake(over), 'riktig'), false, { ...st, temp: async () => { asked++; return 7; } }, NOW); assert.equal(asked, 1); assert.equal([...st.m.values()][0].gm.temp, 7);
  await pull(await login(fake(over), 'riktig'), false, { ...st, temp: async () => { asked++; return 7; } }, NOW); assert.equal(asked, 1);
});
// Samme form som serveren gir etter å ha tatt bort det appen ikke trenger.
const S4 = (more = {}) => ({ id: 'ca78', start: '2026-12-01T00:30:00.435', offset: 60, ms: 3630500, m: 10049.2, hr: 150, max: 171, sport: '1', place: [60.4, 5.3], load: 88.4, exercises: [{ zones: [{ type: 'ZONE_TYPE_SPEED', zones: [{ lowerLimit: 1, inZone: 9 }] }, { type: 'ZONE_TYPE_HEART_RATE', zones: [150, 100, 120, 170, 135].map((l) => ({ lowerLimit: l, inZone: l * 1000 })) }], samples: [{ type: 'HEART_RATE', intervalMillis: 1000, values: Array.from({ length: 600 }, (_, i) => (i === 50 ? null : 140 + i % 5)) }, { type: 'CADENCE', intervalMillis: 1000, values: [84, 86] }, { type: 'POWER', intervalMillis: 1000, values: [1] }], laps: [{ ms: 300000, m: 1000, hr: 148.6 }, { ms: 310000, m: 1000, hr: null }] }], ...more });
const SPORTS4 = { 1: 'Running', 2: 'Treadmill running', 15: 'Strength training', 6: 'Cross-country skiing' };
test('Polar v4: økt med dato, soner, puls, kadens, runder og sted', () => {
  const [x] = fromPolar4([S4()], SPORTS4), [w] = planBrand([x.activity], [], 'polar', NOW);
  assert.equal(x.id, w.id); assert.deepEqual([w.date, w.localStart, w.type, w.name, w.km, w.durationSec, w.avgHr, w.maxHr, w.source], ['2026-12-01', '00:30', 'lop', 'Løpetur', 10.05, 3631, 150, 171, 'polar']);
  assert.deepEqual(w.gm.zones, [100, 120, 135, 150, 170]); assert.equal(w.gm.load, 88); assert.equal(w.gm.cad, 170); assert.equal(x.activity.startLatitude, 60.4);
  assert.ok(x.curve.length >= 55 && x.curve.every(([, b]) => b >= 140)); assert.deepEqual(x.laps, [[1, 300, 149], [1, 310, null]]);
});
test('Polar v4: bare grunntall, mølle, styrke, ukjent idrett og ødelagte økter', () => {
  const of = (/** @type {any} */ m) => planBrand(fromPolar4([S4({ exercises: [], ...m })], SPORTS4).map((x) => x.activity), [], 'polar', NOW)[0];
  const a = of({}); assert.deepEqual([a.km, a.gm.zones, a.gm.gap], [10.05, undefined, null]); assert.equal(of({ sport: '2' }).gm.in, 1); assert.equal(of({ sport: '15', m: null }).type, 'styrke'); assert.deepEqual([of({ sport: '6' }).name, of({ sport: '99' }).name], ['Ski', 'Økt']);
  assert.deepEqual(fromPolar4([S4({ start: null }), S4({ id: null }), S4({ ms: 0 })], SPORTS4), []);
});
test('Polar v4: pust i søvn, bare når tallet er mulig', () => {
  const b = (v) => polarDays({ nights: [], recharge: [{ date: '2026-12-01', rmssd: 50, rri: 1200, ...v }] })[0].breath ?? null;
  assert.equal(b({ resp: 4200 }), 14.3); assert.equal(b({ resp: 4.2 }), null, 'annen enhet enn ventet'); assert.equal(b({ resp: 4.2, breaths: 14.26 }), 14.3, 'da gjelder målingene gjennom natta'); assert.equal(b({ resp: 0, breaths: null }), null); assert.equal(b({}), null);
});
test('Polar v4: søvn, HRV og hvilepuls', () => {
  const [n, x] = polarDays({ nights: [{ date: '2026-12-01', asleep: '24000s', phases: { deep: '6000s', light: '13000s', rem: '5000s', wake: '900s' }, score: 81.2 }, { date: '2026-11-30', asleep: null, phases: null }], recharge: [{ date: '2026-12-01', rmssd: 44.6, rri: 1200 }, { date: '2026-12-02', rmssd: 800, rri: 1 }] });
  assert.deepEqual([n.sleep_s, n.deep_s, n.light_s, n.rem_s, n.awake_s, n.sleep_score, n.hrv, n.resting_hr], [24000, 6000, 13000, 5000, 900, 81, 45, 50]); assert.equal(x, undefined, 'umulige tall lagres ikke');
});

test('Polar: idretten kjennes igjen på nummeret når navnet mangler', () => {
  const of = (/** @type {string} */ sport) => planBrand(fromPolar4([S4({ exercises: [], sport })], {}).map((x) => x.activity), [], 'polar', NOW)[0];
  assert.equal(of('1').type, 'lop'); assert.equal(of('27').type, 'lop'); assert.equal(of('15').type, 'styrke');
  for (const [id, name] of [['2', 'Sykkel'], ['28', 'Skøyter'], ['59', 'Rulleski'], ['7', 'Alpint'], ['55', 'Ellipse']]) { assert.equal(of(id).type, 'annet', name); assert.equal(of(id).name, name); }
  assert.equal(of('9999').name, 'Økt'); assert.equal(of('9999').type, 'annet');
  for (const [id, name] of Object.entries(POLAR_SPORTS)) assert.equal(of(id).type === 'lop', /running|jogging/i.test(name), name);
});
test('Polar: hvert punkt i pulskurven er et snitt', () => {
  const values = Array.from({ length: 3600 }, (_, i) => (i % 2 ? 160 : 140)), [x] = fromPolar4([S4({ exercises: [{ zones: [], laps: [], samples: [{ type: 'HEART_RATE', intervalMillis: 1000, values }] }] })], {});
  assert.ok(x.curve.length > 50 && x.curve.length <= 60); assert.ok(x.curve.every(([, b]) => b === 150));
});
