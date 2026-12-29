import test from 'node:test';
import assert from 'node:assert/strict';
import { hasPace } from '../js/calc.js';
const w = (sport, name = '', more = {}) => ({ type: 'annet', km: 5, sport, name, ...more });
test('tempo vises bare for løping, gange og langrenn', () => {
  for (const s of ['walking', 'casual_walking', 'hiking', 'cross_country_skiing_ws', 'skate_skiing_ws', 'CROSS-COUNTRY_SKIING']) assert.ok(hasPace(w(s)), s);
  for (const s of ['tennis_v2', 'squash', 'paddelball', 'golf', 'resort_skiing', 'backcountry_skiing', 'cycling', 'lap_swimming', 'soccer']) assert.ok(!hasPace(w(s)), s);
  for (const n of ['Langrenn', 'Gåtur', 'Fjelltur']) assert.ok(hasPace(w(undefined, n)) && hasPace(w('other', n)), n);
  for (const n of ['Annet', 'Tennis i Asker', 'Sykkeltur', 'Golf']) assert.ok(!hasPace(w(undefined, n)), n);
  // Idretten fra klokka gjelder foran navnet, og uten distanse er det ikke noe tempo.
  assert.ok(!hasPace(w('tennis_v2', 'Gåtur'))); assert.ok(!hasPace(w('walking', '', { km: null }))); assert.ok(hasPace({ type: 'lop', km: 5, name: '' }));
});
