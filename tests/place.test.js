import test from 'node:test';
import assert from 'node:assert/strict';
import { lesson, split, turned, wordFor } from '../js/place.js';

test('navnet fra klokka snus', () => {
  for (const [a, b] of [['Asker Tennis', 'Tennis i Asker'], ['Huairou Fotturer', 'Gåtur i Huairou'], ['Hakuba Goryu Ski', 'Ski i Hakuba Goryu'], ['Oslo Løping', 'Løping i Oslo'], ['Hong Kong Løping', 'Løping i Hong Kong'], ['Asker Running', 'Løping i Asker'], ['Rio de Janeiro Trail Running', 'Terrengløping i Rio de Janeiro'], ['Ski Løping', 'Løping i Ski'], ['Mo i Rana Løping', 'Løping i Mo i Rana'], ['Asker tennis', 'Tennis i Asker']]) assert.equal(turned(a), b);
});
test('navn uten sted, og det noen har skrevet selv, står som det er', () => {
  for (const n of ['Løping', 'Løping på tredemølle', 'Styrke', 'Strength', 'Tennis', 'Rolig Løping', 'Lang løping', 'Morgen Løping', 'Oslo 10K Løping', 'Asker - Base Løping', 'Overkropp', 'Tennis i Asker', 'min Løping', 'Tennis med Ola', '6 x 800 Løping', '', 'Easy Run', 'Intervall Løping', 'Sykling Løping']) assert.equal(turned(n), n, n);
});
test('i eller på', () => {
  for (const p of ['Voss', 'Lillehammer', 'Gjøvik', 'Røros', 'Askøy', 'Kreta', 'Mallorca', 'Geilo', 'Elverum', 'Kongsberg', 'Runøya', 'Norefjell', 'Hardangervidda', 'Bali', 'Gran Canaria', 'Lamma Island', 'HAMAR']) assert.equal(wordFor(p), 'på', p);
  for (const p of ['Oslo', 'Bergen', 'Asker', 'Trondheim', 'Tromsø', 'Bodø', 'Florø', 'Kowloon', 'Marbella', 'Hemsedal', 'Trysil', 'Mosjøen', 'Åsen', 'Tvedestrand', 'London', 'New York', 'Hafjell', 'Rhode Island', 'Sandnes']) assert.equal(wordFor(p), 'i', p);
});
test('appen lærer av en retting, og den gjelder alle økter fra stedet', () => {
  assert.deepEqual(lesson('Hemsedal Tennis', 'Tennis på Hemsedal'), { place: 'hemsedal', word: 'på' });
  assert.equal(turned('Hemsedal Løping', { hemsedal: 'på' }), 'Løping på Hemsedal'); assert.equal(turned('Voss Ski', { voss: 'i' }), 'Ski i Voss');
  assert.deepEqual(lesson('Hakuba Goryu Ski', 'Kald skitur på Hakuba Goryu '), { place: 'hakuba goryu', word: 'på' });
  assert.equal(lesson('Asker Tennis', 'Finale mot Ola'), null); assert.equal(lesson('Overkropp', 'Trening på Asker'), null); assert.equal(split('Tennis'), null);
});
