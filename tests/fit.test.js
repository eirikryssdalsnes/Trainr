import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import { fitLaps, unzip } from '../supabase/functions/garmin/fit.js';
// Lager en liten FIT-fil med oppdiktede runder, der noen felter er ukjente for appen.
const u32 = (n, big) => { const b = Buffer.alloc(4); if (big) b.writeUInt32BE(n); else b.writeUInt32LE(n); return b; };
function fit(laps, big = false) {
  const def = Buffer.from([0x60, 0, big ? 1 : 0, ...(big ? [0, 19] : [19, 0]), 5, 254, 2, 132, 8, 4, 134, 9, 4, 134, 15, 1, 2, 23, 1, 0, 1, 0, 3, 0]);
  const other = Buffer.from([0x41, 0, 0, 20, 0, 1, 253, 4, 134]), rec = Buffer.from([0x01, 1, 2, 3, 4]), packed = Buffer.from([0xa5, 1, 2, 3, 4]);
  const rows = laps.map(([s, m, hr, i]) => Buffer.concat([Buffer.from([0, 9, 9]), u32(s, big), u32(m, big), Buffer.from([hr, i, 7, 7, 7])]));
  const body = Buffer.concat([def, other, rec, ...rows.flatMap((r) => [r, packed])]);
  return new Uint8Array(Buffer.concat([Buffer.from([14, 32, 0, 0]), u32(body.length), Buffer.from('.FIT'), Buffer.from([0, 0]), body, Buffer.from([0, 0])]));
}
function zip(data, method, name = '1_ACTIVITY.fit') {
  const c = method ? deflateRawSync(data) : Buffer.from(data), n = Buffer.from(name), l = Buffer.alloc(30), d = Buffer.alloc(46), e = Buffer.alloc(22);
  l.writeUInt32LE(0x04034b50); l.writeUInt16LE(n.length, 26);
  d.writeUInt32LE(0x02014b50); d.writeUInt16LE(method, 10); d.writeUInt32LE(c.length, 20); d.writeUInt16LE(n.length, 28);
  e.writeUInt32LE(0x06054b50); e.writeUInt16LE(1, 10); e.writeUInt32LE(30 + n.length + c.length, 16);
  return new Uint8Array(Buffer.concat([l, n, c, d, n, e]));
}
const laps = [[300400, 100000, 150, 0], [60000, 0xffffffff, 0xff, 4]], want = [{ m: 1000, s: 300.4, hr: 150, rest: false }, { m: null, s: 60, hr: null, rest: true }];

test('runder leses fra FIT, begge byterekkefølger', () => {
  assert.deepEqual(fitLaps(fit(laps)), want); assert.deepEqual(fitLaps(fit(laps, true)), want);
  assert.deepEqual(fitLaps(new Uint8Array(40)), []); assert.deepEqual(fitLaps(new Uint8Array(3)), []);
});
test('zip pakkes ut, med og uten komprimering', async () => {
  const f = fit(laps);
  for (const m of [0, 8]) assert.deepEqual(fitLaps(await unzip(zip(f, m))), want);
  assert.equal(await unzip(zip(f, 8, 'x.txt')), null); assert.equal(await unzip(new Uint8Array(5)), null);
});
