import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, addMonths, dateKey, dayDate, daysBetween, daysInMonth, greeting, longDate, nearDate, timeOf, weekStart, weekday, moveTo } from '../js/dates.js';
const at = (iso) => Date.parse(iso);

test('datoen følger norsk tid, ikke UTC', () => {
  assert.equal(dateKey(at('2026-12-26T22:59:59Z')), '2026-12-26'); // 23:59 vintertid
  assert.equal(dateKey(at('2026-12-26T23:00:00Z')), '2026-12-27'); // 00:00 vintertid
  assert.equal(dateKey(at('2026-07-01T21:59:59Z')), '2026-07-01');
  assert.equal(dateKey(at('2026-07-01T22:00:00Z')), '2026-07-02'); // sommertid
  assert.equal(dateKey(at('2026-12-31T23:30:00Z')), '2027-01-01');
  assert.equal(timeOf(at('2026-12-26T23:05:00Z')), '00:05'); assert.equal(timeOf(at('2026-07-01T14:30:00Z')), '16:30');
});
test('uka starter mandag', () => {
  assert.equal(weekStart('2026-12-27'), '2026-12-21'); assert.equal(weekStart('2026-12-28'), '2026-12-28'); assert.equal(weekStart('2026-12-21'), '2026-12-21');
  assert.equal(weekStart('2027-01-03'), '2026-12-28'); // over årsskiftet
  assert.equal(weekday('2026-12-27'), 0);
});
test('dager telles riktig over sommertid', () => {
  assert.equal(addDays('2026-03-28', 2), '2026-03-30'); assert.equal(daysBetween('2026-03-28', '2026-03-30'), 2);
  assert.equal(addDays('2026-10-24', 2), '2026-10-26'); assert.equal(weekStart('2026-03-29'), '2026-03-23');
});
test('måneder', () => {
  assert.equal(daysInMonth(2028, 2), 29); assert.equal(daysInMonth(2026, 2), 28); assert.equal(daysInMonth(2026, 12), 31);
  assert.equal(addMonths('2026-12', 1), '2027-01'); assert.equal(addMonths('2027-01', -1), '2026-12');
});
test('norsk datotekst', () => {
  assert.equal(dayDate('2026-12-27', '2026-12-27'), 'Søndag 27. desember'); assert.equal(longDate('2026-12-27', '2027-01-02'), '27. desember 2026');
});
test('flyttes en økt til en annen dato, beholdes klokkeslettet også over sommertid', () => {
  for (const [from, date, want] of [['2026-12-27T18:30:00+01:00', '2026-12-20', '2026-12-20T18:30:00+01:00'], ['2026-04-10T18:30:00+02:00', '2026-03-10', '2026-03-10T18:30:00+01:00'], ['2026-03-10T00:10:00+01:00', '2026-04-10', '2026-04-10T00:10:00+02:00'], ['2026-10-26T23:50:00+01:00', '2026-10-24', '2026-10-24T23:50:00+02:00']]) assert.equal(moveTo(Date.parse(from), date), Date.parse(want));
});

test('hilsenen følger klokka i Norge', () => {
  const by = { '03:59': 'kveld', '04:00': 'morgen', '09:59': 'morgen', '10:00': 'formiddag', '12:00': 'ettermiddag', '17:59': 'ettermiddag', '18:00': 'kveld', '00:12': 'kveld' };
  for (const [t, w] of Object.entries(by)) { assert.equal(greeting(at(`2026-12-31T${t}:00+01:00`), 'Kari'), `God ${w}, Kari`, t); assert.equal(greeting(at(`2026-07-01T${t}:00+02:00`)), `God ${w}`, t); }
});
test('årstallet utelates når dagen er nær, også over nyttår', () => {
  assert.equal(nearDate('2026-12-23', '2027-01-01'), '23. desember'); assert.equal(nearDate('2027-03-02', '2027-01-01'), '2. mars');
  assert.equal(nearDate('2026-06-16', '2027-01-01'), '16. juni 2026'); assert.equal(nearDate('2026-02-01', '2026-12-01'), '1. februar');
});
