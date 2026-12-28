// @ts-nocheck
// Leser rundene fra øktfilen til Garmin: en zip med én FIT-fil. Dekket av tests/fit.test.js.

/** Første .fit-fil i zip-en. @param {Uint8Array} zip @returns {Promise<Uint8Array|null>} */
export async function unzip(zip) {
  const v = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  let end = zip.length - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) return null;
  for (let n = v.getUint16(end + 10, true), p = v.getUint32(end + 16, true); n > 0; n--) {
    const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), len = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true);
    const name = new TextDecoder().decode(zip.subarray(p + 46, p + 46 + len));
    if (/\.fit$/i.test(name)) {
      const from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), data = zip.slice(from, from + size);
      if (method === 0) return data;
      return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    }
    p += 46 + len + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return null;
}

const LAP = 19, TIMER = 8, DISTANCE = 9, HR = 15, INTENSITY = 23;
/** Rundene i en FIT-fil. rest er pauser mellom drag. @param {Uint8Array} f @returns {{m:number|null, s:number|null, hr:number|null, rest:boolean}[]} */
export function fitLaps(f) {
  const v = new DataView(f.buffer, f.byteOffset, f.byteLength), out = [], defs = new Map();
  if (f.length < 14 || new TextDecoder().decode(f.subarray(8, 12)) !== '.FIT') return [];
  let p = f[0];
  const end = Math.min(f.length, p + v.getUint32(4, true));
  while (p < end) {
    const h = f[p++], packed = h & 0x80;
    if (!packed && h & 0x40) {
      const little = f[p + 1] === 0, global = v.getUint16(p + 2, little), fields = []; let size = 0, n = f[p + 4]; p += 5;
      for (; n > 0; n--, p += 3) { fields.push({ num: f[p], size: f[p + 1], at: size }); size += f[p + 1]; }
      if (h & 0x20) for (n = f[p++]; n > 0; n--, p += 3) size += f[p + 1];
      defs.set(h & 0x0f, { little, global, fields, size });
      continue;
    }
    const d = defs.get(packed ? (h >> 5) & 3 : h & 0x0f);
    if (!d) throw new Error('FIT: ukjent post');
    if (d.global === LAP && p + d.size <= f.length) {
      const get = (num, size) => { const x = d.fields.find((y) => y.num === num && y.size === size); if (!x) return null; const n = size === 4 ? v.getUint32(p + x.at, d.little) : f[p + x.at]; return n === (size === 4 ? 0xffffffff : 0xff) ? null : n; };
      const s = get(TIMER, 4), m = get(DISTANCE, 4);
      out.push({ m: m === null ? null : m / 100, s: s === null ? null : s / 1000, hr: get(HR, 1), rest: [1, 4].includes(get(INTENSITY, 1)) });
    }
    p += d.size;
  }
  return out;
}
