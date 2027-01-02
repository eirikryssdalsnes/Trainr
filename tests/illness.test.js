import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays } from '../js/dates.js';
import { NIGHTS, gauge, off, score, usual } from '../js/illness.js';
// Oppdiktede netter. Den siste i lista er natt til T. Et tall er hvor langt natta er fra det vanlige, i alle målingene.
const T = '2026-12-31', night = (x) => ({ sleep_s: 27000, sleep_hr: 50 + 4 * x, resting_hr: 46 + 4 * x, hrv: 60 - 7.2 * x, breath: 13 + 2 * x }), none = { sleep_s: null, sleep_hr: null, resting_hr: null, hrv: null, breath: null };
const make = (list, end = T) => list.map((v, i) => ({ date: addDays(end, i - list.length + 1), ...(v === null ? none : typeof v === 'object' ? v : night(v)) })), flat = (n, v = 0) => Array(n).fill(v), state = (list, today = T) => gauge(make(list), today)?.state;
test('tallet for natta er 1 når alle målingene er på grensen', () => { assert.ok(Math.abs(score(make([...flat(20), 1]), T) - 1) < 1e-9); assert.ok(Math.abs(score(make(flat(20)), T)) < 1e-9); });
test('to netter på rad gir varsel, og kraftig utslag gir trolig syk', () => {
  assert.equal(state([...flat(20), 0.6, 0.6]), 'kan'); assert.equal(state([...flat(20), 1.2, 1]), 'syk'); assert.equal(state([...flat(20), 0, 2]), 'frisk', 'aldri etter én natt'); assert.equal(state([...flat(20), 2, 0.4]), 'frisk'); assert.equal(state([...flat(20), 1, 1, 0]), 'frisk', 'over når natta er som vanlig');
  assert.equal(state([...flat(20), 1, null, 1]), 'frisk', 'natta imellom må være målt');
});
test('flere målinger sammen teller mer enn én', () => {
  const two = (v) => state([...flat(20), { ...night(0), ...v }, { ...night(0), ...v }]);
  assert.equal(two({ sleep_hr: 54 }), 'frisk', 'bare litt høy puls i søvn'); assert.equal(two({ sleep_hr: 54, resting_hr: 50 }), 'kan'); assert.equal(two({ hrv: 45 }), 'kan', 'HRV langt under'); assert.equal(two({ breath: 15 }), 'frisk'); assert.equal(two({ sleep_hr: 56, resting_hr: 52, hrv: 52 }), 'syk');
  assert.equal(two({ sleep_hr: 44, resting_hr: 40, hrv: 75 }), 'frisk', 'lav puls og høy HRV er ikke et tegn på sykdom');
});
test('målinger som mangler, trekker ikke ned', () => {
  const only = (x) => ({ sleep_s: 27000, resting_hr: 46 + 4 * x, hrv: null }), r = make([...flat(20).map(only), only(1)]);
  assert.equal(score(r, T), 1, 'som fra Polar og WHOOP'); assert.equal(score(make([...flat(20), { sleep_s: 27000, hrv: 40 }]), T), null, 'uten puls'); assert.equal(score([], T), null);
});
test('natta før flytter ikke det vanlige', () => assert.equal(usual(make([...flat(20), 2, 1]), 'sleep_hr', T).mid, 50));
test('for få netter, og netter som er for gamle eller for korte', () => {
  assert.deepEqual([gauge(make(flat(4)), T).state, gauge(make(flat(4)), T).nights], ['faa', 4]); assert.equal(state(flat(NIGHTS - 1)), 'faa'); assert.equal(state(flat(NIGHTS)), 'frisk');
  assert.equal(state(flat(60), addDays(T, 40)), 'faa', 'nettene faller ut etter seks uker'); assert.equal(gauge(make(flat(20).map(() => ({ ...night(0), sleep_s: 4 * 3600 }))), T), null, 'korte netter teller ikke'); assert.equal(gauge([], T), null);
});
test('ikke målt i natt', () => { assert.equal(state(flat(30), addDays(T, 1)), 'frisk', 'klokka kan være sen om morgenen'); assert.equal(state(flat(30), addDays(T, 2)), 'gammel'); });
test('HRV følger variasjonen til den enkelte, og lav HRV teller som avvik', () => {
  const r = make(Array.from({ length: 30 }, (_, i) => ({ ...night(0), hrv: i % 2 ? 50 : 70 }))); assert.ok(usual(r, 'hrv', T).tol > 20);
  const s = make([...flat(20), 1]); assert.ok(Math.abs(off(s, 'hrv', s[20]) - 1) < 1e-9); assert.equal(usual(s, 'breath', T).tol, 2);
});
