import test from 'node:test';
import assert from 'node:assert/strict';
import { sportOf } from '../js/calc.js';
import { sportWord, swapped } from '../js/place.js';
import { SPORTS, entry, fieldsOf, isCardio, sportIcon, sportOrder } from '../js/data/sports.js';
import { I } from '../js/data/icons.js';
const w = (type, name = '', source = 'manual', sport = undefined) => ({ type, name, source, sport });

test('hver idrett i lista har figur, og kjennes igjen på både navnet og Garmins navn', () => {
  for (const [icon, name, key] of SPORTS) { assert.ok(I[icon], icon); assert.equal(sportIcon(name), icon, name); assert.equal(sportIcon(key), icon, key); }
  assert.equal(sportIcon('Yoga'), 'klokke'); assert.equal(sportIcon(''), 'klokke');
});
test('hver idrett får tallene som hører til', () => {
  assert.equal(fieldsOf('svom').km, 'm'); assert.equal(fieldsOf('ski').km, 'km'); assert.equal(fieldsOf('lop').km, 'km'); assert.equal(fieldsOf('padel').km, undefined); assert.ok(fieldsOf('tur').up); assert.ok(!fieldsOf('ski').up); assert.deepEqual(fieldsOf('klokke'), {});
});
test('rekkefølgen følger det som er lagt inn for hånd, ikke det klokka har hentet', () => {
  assert.deepEqual(sportOrder([]).slice(0, 2), ['styrke', 'lop']); assert.equal(sportOrder([]).at(-1), 'klokke');
  const watch = Array.from({ length: 50 }, () => w('lop', 'Løpetur', 'garmin')); assert.equal(sportOrder(watch)[0], 'styrke');
  const o = sportOrder([...watch, w('annet', 'Padel'), w('annet', 'Padel'), w('annet', 'Kamp', 'manual', 'tennis'), w('annet', 'Yoga'), w('annet', 'Yoga'), w('annet', 'Yoga')]);
  assert.deepEqual(o.slice(0, 4), ['padel', 'tennis', 'styrke', 'lop']); assert.equal(o.at(-1), 'klokke'); assert.equal(new Set(o).size, o.length);
});
test('kondisjon skilles fra resten', () => {
  const c = (t) => isCardio(sportIcon(t), t);
  for (const t of ['cross_country_skiing_ws', 'Langrenn', 'cycling', 'indoor_cycling', 'open_water_swimming', 'hiking', 'walking', 'backcountry_skiing', 'indoor_cardio', 'hiit', 'kayaking_v2', 'Roing', 'free_multisport']) assert.ok(c(t), t);
  for (const t of ['tennis_v2', 'paddelball', 'squash', 'basketball', 'volleyball', 'yoga', 'resort_skiing', 'Økt', 'other', '']) assert.ok(!c(t), t);
  assert.deepEqual(SPORTS.filter(([k]) => !isCardio(k)).map(([k]) => k), ['tennis', 'padel', 'squash', 'alpint']);
});
test('idretten er det som er valgt, aldri det brukeren skriver', () => {
  assert.equal(sportOf({ source: 'garmin', sport: 'other', name: 'Roing med far', raw: 'Økt' }), 'Økt'); assert.equal(sportOf({ source: 'garmin', sport: 'other', name: 'Asker Tennis' }), 'Asker Tennis');
  assert.equal(sportOf({ source: 'garmin', sport: 'indoor_cardio', pick: 'tennis', name: 'x' }), 'tennis'); assert.equal(sportOf({ source: 'manual', sport: 'other', name: 'Tennis' }), 'other'); assert.equal(sportOf({ source: 'manual', name: 'Tennis' }), 'Tennis');
  assert.ok(isCardio('klokke', entry('kondisjon')[2])); assert.ok(!isCardio('klokke', entry('klokke')[2])); assert.deepEqual(sportOrder([]).slice(-2), ['kondisjon', 'klokke']);
});
test('navnet fra klokka følger idretten, men ikke et navn noen har skrevet', () => {
  assert.equal(swapped('Økt', 'Tennis'), 'Tennis'); assert.equal(swapped('Asker Cardio', 'Tennis'), 'Tennis i Asker'); assert.equal(swapped('Asker Gåtur', 'Fjelltur'), 'Fjelltur i Asker'); assert.equal(swapped('Tennis', 'Padel'), 'Padel');
  assert.equal(swapped('Rolig Løping', 'Langrenn'), 'Rolig Løping'); assert.equal(swapped('Kamp mot Ola', 'Tennis'), 'Kamp mot Ola'); assert.equal(swapped('Free multisport', 'Roing'), 'Roing');
  assert.equal(sportWord('basketball'), 'Basketball'); assert.equal(sportWord('tennis_v2'), 'Tennis'); assert.equal(sportWord('indoor_cardio'), undefined);
});
