import test from 'node:test';
import assert from 'node:assert/strict';
import { PERIODS, lastDays, latest, mean, spans, trusted, whySleep } from '../js/health.js';
const r = (date, v) => ({ date, sleep_s: null, steps: null, resting_hr: null, hrv: null, ...v });
const R = [r('2026-12-10', { resting_hr: 52 }), r('2026-12-15', { sleep_s: 27000, resting_hr: 50 }), r('2026-12-17', { steps: 30, resting_hr: 48 })];
test('siste verdi og alder', () => {
  assert.equal(latest(R, 'sleep_s', '2026-12-17').date, '2026-12-15'); assert.equal(latest(R, 'sleep_s', '2026-12-27', 6), null);
  assert.equal(latest(R, 'steps', '2026-12-16'), null); assert.equal(latest([], 'steps', '2026-12-16'), null);
});
test('dager uten data er tomme og teller ikke i snittet', () => {
  assert.deepEqual(lastDays(R, 'resting_hr', '2026-12-17', 3), [50, null, 48]); assert.equal(mean([50, null, 48]), 49); assert.equal(mean([null]), null);
});
test('hvilepuls og HRV brukes bare når klokka var på om natten', () => {
  const H = 3600, rows = [r('2026-12-01', { resting_hr: 85, hrv: 40 }), r('2026-12-02', { resting_hr: 60, hrv: 9, sleep_s: 0.3 * H }), r('2026-12-03', { resting_hr: 51, hrv: 80, sleep_s: 5 * H }), r('2026-12-04', { steps: 20 })], T = trusted(rows);
  assert.deepEqual(T.map((x) => [x.resting_hr, x.hrv]), [[null, null], [null, null], [51, 80], [null, null]]); assert.equal(T[1].sleep_s, 0.3 * H, 'søvnen vises likevel'); assert.equal(rows[0].resting_hr, 85, 'rådataene røres ikke'); assert.equal(trusted(rows), T);
});
test('perioder: dager og måneder', () => {
  const S = [r('2026-11-30', { steps: 4000 }), r('2026-12-15', { steps: 6000 }), r('2026-12-16', { steps: 8000 }), r('2026-12-17', { steps: 100 })], T = '2026-12-17';
  const d = spans(S, 'steps', T, 30); assert.equal(d.length, 30); assert.deepEqual([d[29], d[28].v, d[0].from, d[0].v], [{ from: T, to: T, v: 100 }, 8000, '2026-11-18', null]);
  const u = spans(S, 'steps', T, 7); assert.deepEqual([u.length, u[0].from, u[6].v], [7, '2026-12-11', 100]); assert.deepEqual(PERIODS.map((p) => p[0]), [7, 30, 365]);
  const y = spans(S, 'steps', T, 365); assert.deepEqual([y.length, y[0].from, y[11].v, y[10], y[9].v], [12, '2026-01-01', 7000, { from: '2026-11-01', to: '2026-11-30', v: 4000 }, null], 'dagen i dag er ikke ferdig og teller ikke');
  assert.equal(spans(R, 'resting_hr', '2026-12-17', 365)[11].v, 50, 'andre målinger tar med i dag'); assert.equal(spans([{ date: T }], 'steps', T, 30)[29].v, null, 'eldre rader mangler feltet');
});
test('rader fra før skritt kom, gir ingen verdi', () => assert.equal(latest([{ date: '2026-12-17' }], 'steps', '2026-12-17'), null));
test('forklaringen på søvnscoren', () => {
  const w = (sleep_score, sleep_parts) => whySleep(r('2026-12-01', { sleep_score, sleep_parts }));
  assert.equal(w(71, { len: 'F-', deep: 'E', rem: 'P-', awake: 'F', calm: 'F', stress: 'F' }), 'Du fikk lite REM-søvn og sov litt kort, men fikk godt med dyp søvn.');
  assert.equal(w(36, { len: 'P-', deep: 'E', rem: 'P-' }), 'Du sov for kort og fikk lite REM-søvn.', 'en svært kort natt begynner med lengden');
  assert.equal(w(92, { len: 'G-', deep: 'E', rem: 'F-', awake: 'E' }), 'Du sov lenge nok og fikk godt med dyp søvn.');
  assert.equal(w(83, { len: 'F-', deep: 'E', rem: 'G', awake: 'E' }), 'Du fikk godt med dyp søvn og våknet lite, men sov litt kort.');
  assert.equal(w(75, { len: 'F+', rem: 'F+', deep: 'E' }), 'Du sov litt vel lenge, men fikk godt med dyp søvn.', 'mye REM er ikke noe som trakk ned');
  assert.equal(w(75, { awake: 'P', calm: 'P', len: 'G-' }), 'Du våknet mange ganger og sov urolig, men lenge nok.');
  assert.equal(w(82, { len: 'G', rem: 'F-', deep: 'E' }), 'Du sov lenge nok og fikk godt med dyp søvn, men litt lite REM-søvn.');
  assert.equal(w(28, { len: 'P-', stress: 'P' }), 'Du sov for kort, og kroppen var stresset.');
  assert.equal(w(77, { rem: 'P-', stress: 'F', len: 'G' }), 'Du fikk lite REM-søvn, og kroppen var litt stresset, men du sov lenge nok.');
  assert.equal(w(70, { deep: 'G' }), 'Du fikk godt med dyp søvn.');
  assert.deepEqual([w(80, null), w(80, undefined), w(null, { len: 'E' }), w(70, {})], ['', '', '', ''], 'uten vurdering vises ingenting');
});
