import test from 'node:test';
import assert from 'node:assert/strict';
import { lastDays, latest, mean, nightTrend, spans, stressWord, trusted } from '../js/health.js';
const r = (date, v) => ({ date, sleep_s: null, stress: null, resting_hr: null, hrv: null, ...v });
const R = [r('2026-12-10', { resting_hr: 52 }), r('2026-12-15', { sleep_s: 27000, resting_hr: 50 }), r('2026-12-17', { stress: 30, resting_hr: 48 })];
test('siste verdi og alder', () => {
  assert.equal(latest(R, 'sleep_s', '2026-12-17').date, '2026-12-15'); assert.equal(latest(R, 'sleep_s', '2026-12-27', 6), null);
  assert.equal(latest(R, 'stress', '2026-12-16'), null); assert.equal(latest([], 'stress', '2026-12-16'), null);
});
test('dager uten data er tomme og teller ikke i snittet', () => {
  assert.deepEqual(lastDays(R, 'resting_hr', '2026-12-17', 3), [50, null, 48]); assert.equal(mean([50, null, 48]), 49); assert.equal(mean([null]), null);
});
test('hvilepuls og HRV brukes bare når klokka var på om natten', () => {
  const H = 3600, rows = [r('2026-12-01', { resting_hr: 85, hrv: 40 }), r('2026-12-02', { resting_hr: 60, hrv: 9, sleep_s: 0.3 * H }), r('2026-12-03', { resting_hr: 51, hrv: 80, sleep_s: 5 * H }), r('2026-12-04', { stress: 20 })], T = trusted(rows);
  assert.deepEqual(T.map((x) => [x.resting_hr, x.hrv]), [[null, null], [null, null], [51, 80], [null, null]]); assert.equal(T[1].sleep_s, 0.3 * H, 'søvnen vises likevel'); assert.equal(rows[0].resting_hr, 85, 'rådataene røres ikke'); assert.equal(trusted(rows), T);
});
test('trenden trenger nok netter, og pilen en tydelig forskjell', () => {
  const days = (/** @type {number} */ from, /** @type {number} */ n, /** @type {any} */ v) => Array.from({ length: n }, (_, i) => r(new Date(Date.UTC(2026, 11, 31 - from - i)).toISOString().slice(0, 10), v)), T = '2026-12-31', of = (/** @type {any[]} */ l, k = /** @type {'resting_hr'|'hrv'} */ ('resting_hr')) => nightTrend(l, k, T), base = days(7, 28, { resting_hr: 50, hrv: 80 });
  assert.equal(of(days(0, 2, { resting_hr: 50 })), null); assert.deepEqual(of(days(0, 3, { resting_hr: 54 })), { v: 54, dir: 0 }, 'ingenting å sammenligne med');
  assert.deepEqual([51, 52, 48, 49].map((v) => of([...days(0, 5, { resting_hr: v }), ...base])?.dir), [0, 1, -1, 0]); assert.deepEqual([85, 87, 74, 73].map((v) => of([...days(0, 5, { hrv: v }), ...base], 'hrv')?.dir), [0, 1, 0, -1]);
});
test('stressnivå', () => assert.deepEqual([25, 26, 51, 76].map(stressWord), ['HVILE', 'LAV', 'MIDDELS', 'HØY']));
test('perioder: dager, uker og måneder', () => {
  const S = [r('2026-11-30', { steps: 4000 }), r('2026-12-15', { steps: 6000 }), r('2026-12-16', { steps: 8000 }), r('2026-12-17', { steps: 100 })], T = '2026-12-17';
  const d = spans(S, 'steps', T, 28); assert.equal(d.length, 28); assert.deepEqual([d[27], d[26].v, d[0].from, d[0].v], [{ from: T, to: T, v: 100 }, 8000, '2026-11-20', null]);
  const w = spans(S, 'steps', T, 91); assert.equal(w.length, 13); assert.deepEqual(w[12], { from: '2026-12-14', to: '2026-12-20', v: 7000 }, 'dagen i dag er ikke ferdig og teller ikke'); assert.equal(w[10].v, 4000); assert.equal(w[11].v, null);
  const y = spans(S, 'steps', T, 365); assert.deepEqual([y.length, y[0].from, y[11].v, y[10], y[9].v], [12, '2026-01-01', 7000, { from: '2026-11-01', to: '2026-11-30', v: 4000 }, null]);
  assert.equal(spans(R, 'resting_hr', '2026-12-17', 91)[12].v, 49, 'andre målinger tar med i dag'); assert.equal(spans([{ date: T }], 'steps', T, 28)[27].v, null, 'eldre rader mangler feltet');
});
test('rader fra før skritt kom, gir ingen verdi', () => assert.equal(latest(R, 'steps', '2026-12-17'), null));
test('stress i dag er ikke ferdig målt', () => { const S = [r('2026-12-16', { stress: 30 }), r('2026-12-17', { stress: 90 })]; const d = spans(S, 'stress', '2026-12-17', 28); assert.deepEqual([d[26].v, d[27].v, spans(S, 'stress', '2026-12-17', 91)[12].v], [30, null, 30]); });
