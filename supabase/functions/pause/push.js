// Web Push: signerer (VAPID, RFC 8292) og krypterer (RFC 8291 og 8188) et varsel. Bare innebygd kryptografi, så det samme kjører på serveren og i testene.
const enc = new TextEncoder();
/** @param {Uint8Array|ArrayBuffer} b */
export const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
/** @param {string} s */
export const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
/** @param {...Uint8Array} l */
const join = (...l) => { const o = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of l) { o.set(x, i); i += x.length; } return o; };
const EC = { name: 'ECDSA', namedCurve: 'P-256' }, DH = { name: 'ECDH', namedCurve: 'P-256' };

/** Nytt nøkkelpar. Den offentlige delen går til appen, den private blir på serveren. */
export async function newKeys() {
  const k = await crypto.subtle.generateKey(EC, true, ['sign', 'verify']);
  return { pub: b64(await crypto.subtle.exportKey('raw', k.publicKey)), priv: JSON.stringify(await crypto.subtle.exportKey('jwk', k.privateKey)) };
}
/** Beviser for Apple og Google hvem som sender. @param {string} endpoint @param {{pub:string, priv:string}} keys @param {string} sub @param {number} now */
export async function vapid(endpoint, keys, sub, now) {
  const key = await crypto.subtle.importKey('jwk', JSON.parse(keys.priv), EC, false, ['sign']);
  const body = `${b64(enc.encode('{"typ":"JWT","alg":"ES256"}'))}.${b64(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub })))}`;
  return `vapid t=${body}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(body)))}, k=${keys.pub}`;
}
/** @param {Uint8Array} salt @param {Uint8Array} ikm @param {Uint8Array} info @param {number} n */
async function hkdf(salt, ikm, info, n) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, n * 8));
}
/** Krypterer teksten så bare telefonen kan lese den. @param {string} text @param {string} p256dh @param {string} auth @param {{salt:Uint8Array, pair:CryptoKeyPair}} [fixed] faste verdier i testene */
export async function encrypt(text, p256dh, auth, fixed) {
  const salt = fixed?.salt ?? crypto.getRandomValues(new Uint8Array(16)), pair = fixed?.pair ?? /** @type {CryptoKeyPair} */ (await crypto.subtle.generateKey(DH, true, ['deriveBits']));
  const theirs = unb64(p256dh), mine = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', theirs, DH, false, []) }, pair.privateKey, 256));
  const ikm = await hkdf(unb64(auth), shared, join(enc.encode('WebPush: info\0'), theirs, mine), 32);
  const key = await crypto.subtle.importKey('raw', await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']), iv = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, join(enc.encode(text), new Uint8Array([2]))));
  return join(salt, new Uint8Array([0, 0, 16, 0, mine.length]), mine, data);
}
