import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays } from '../js/dates.js';
import { NIGHTS, gauge, pulseKey, rise, spell, usual } from '../js/illness.js';
// Oppdiktede netter. Den siste i lista er natt til T.
const T = '2026-12-31', make = (list, end = T) => list.map((v, i) => ({ date: addDays(end, i - list.length + 1), sleep_s: 27000, resting_hr: null, hrv: null, ...(v === null ? { sleep_s: null, sleep_hr: null } : typeof v === 'object' ? v : { sleep_hr: v }) })), flat = (n, v = 50) => Array(n).fill(v), K = 'sleep_hr';
const state = (list, sick = null, today = T) => gauge(make(list), K, today, sick)?.state;
test('to netter på rad med minst fire slag over det vanlige', () => {
  assert.equal(state([...flat(20), 54, 54]), 'kan'); assert.equal(state([...flat(20), 50, 60]), 'frisk', 'én natt er ikke nok'); assert.equal(state([...flat(20), 53, 60]), 'frisk', 'tre slag er ikke nok'); assert.equal(state([...flat(20), 60, 60, 50]), 'frisk', 'over når pulsen er vanlig igjen');
  assert.equal(state([...flat(20), 60, null, 60]), 'frisk', 'natta imellom må være målt'); assert.equal(gauge(make([...flat(20), 56, 57, 58]), K, T, null).row, 3);
});
test('natta før flytter ikke det vanlige', () => { const r = make([...flat(20), 80, 54]); assert.equal(usual(r, K, T, null).mid, 50); assert.equal(rise(r, K, T, null), 4); });
test('for få netter, og netter som er for gamle eller for korte', () => {
  assert.deepEqual([gauge(make(flat(4)), K, T, null).state, gauge(make(flat(4)), K, T, null).nights], ['faa', 4]); assert.equal(state(flat(NIGHTS - 1)), 'faa'); assert.equal(state(flat(NIGHTS)), 'frisk');
  assert.equal(state(flat(60), null, addDays(T, 40)), 'faa', 'nettene faller ut etter seks uker'); assert.equal(gauge(make(flat(20).map((v) => ({ sleep_hr: v, sleep_s: 4 * 3600 }))), K, T, null), null, 'korte netter teller ikke');
  assert.equal(gauge([], K, T, null), null); assert.equal(gauge([{ date: T, sleep_s: 27000 }], K, T, null), null, 'eldre rader mangler feltet');
});
test('ikke målt i natt', () => { assert.equal(state(flat(30), null, addDays(T, 1)), 'frisk', 'klokka kan være sen om morgenen'); assert.equal(state(flat(30), null, addDays(T, 2)), 'gammel'); });
test('syk vises bare når brukeren har meldt fra', () => {
  const on = { no: null, list: [{ from: T, to: null, kind: 'feber' }] };
  assert.equal(state([...flat(20), 90, 90, 90]), 'kan'); assert.equal(state(flat(20), on), 'syk'); assert.equal(gauge([], K, T, on).state, 'syk', 'også uten klokke'); assert.equal(spell({ no: null, list: [{ from: '2026-12-01', to: T, kind: 'lett' }] }, T), null);
});
test('sykedager er ikke med i det vanlige', () => {
  const r = make([...flat(14), ...flat(15, 70), 50, 50]), from = r[14].date, to = r[29].date;
  assert.equal(usual(r, K, T, { no: null, list: [{ from, to, kind: 'feber' }] }).mid, 50); assert.equal(usual(r, K, T, null).mid, 70);
});
test('puls i søvn heter noe annet fra Polar og WHOOP', () => assert.deepEqual([undefined, 'garmin', 'polar', 'whoop'].map(pulseKey), [K, K, 'resting_hr', 'resting_hr']));
test('HRV følger variasjonen til den enkelte, og pusten trenger to', () => {
  const r = make(Array.from({ length: 30 }, (_, i) => ({ hrv: i % 2 ? 50 : 70, breath: 12 }))); assert.ok(usual(r, 'hrv', T, null).tol > 20); assert.equal(usual(r, 'breath', T, null).tol, 2);
  assert.ok(Math.abs(usual(make(flat(30).map(() => ({ hrv: 60 }))), 'hrv', T, null).tol - 7.2) < 1e-9);
});
