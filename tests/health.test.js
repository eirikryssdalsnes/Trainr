import test from 'node:test';
import assert from 'node:assert/strict';
import { lastDays, latest, mean, stressWord, weekTrend } from '../js/health.js';
const r = (date, v) => ({ date, sleep_s: null, stress: null, resting_hr: null, ...v });
const R = [r('2026-12-10', { resting_hr: 52 }), r('2026-12-15', { sleep_s: 27000, resting_hr: 50 }), r('2026-12-17', { stress: 30, resting_hr: 48 })];
test('siste verdi og alder', () => {
  assert.equal(latest(R, 'sleep_s', '2026-12-17').date, '2026-12-15'); assert.equal(latest(R, 'sleep_s', '2026-12-27', 6), null);
  assert.equal(latest(R, 'stress', '2026-12-16'), null); assert.equal(latest([], 'stress', '2026-12-16'), null);
});
test('dager uten data er tomme og teller ikke i snittet', () => {
  assert.deepEqual(lastDays(R, 'resting_hr', '2026-12-17', 3), [50, null, 48]); assert.equal(mean([50, null, 48]), 49); assert.equal(mean([null]), null);
});
test('trend mot uka før', () => {
  assert.deepEqual(weekTrend(R, 'resting_hr', '2026-12-17'), { v: 49, dir: -1 }); assert.equal(weekTrend(R, 'resting_hr', '2026-12-27'), null);
});
test('stressnivå', () => assert.deepEqual([25, 26, 51, 76].map(stressWord), ['HVILE', 'LAV', 'MIDDELS', 'HØY']));
