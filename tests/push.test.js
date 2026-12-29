import test from 'node:test';
import assert from 'node:assert/strict';
import { b64, encrypt, newKeys, unb64, vapid } from '../supabase/functions/pause/push.js';

test('kryptering følger eksempelet i RFC 8291', async () => {
  const pub = unb64('BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8');
  const jwk = { kty: 'EC', crv: 'P-256', x: b64(pub.slice(1, 33)), y: b64(pub.slice(33)), ext: true }, DH = { name: 'ECDH', namedCurve: 'P-256' };
  const pair = { publicKey: await crypto.subtle.importKey('jwk', jwk, DH, true, []), privateKey: await crypto.subtle.importKey('jwk', { ...jwk, d: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw' }, DH, true, ['deriveBits']) };
  const out = await encrypt('When I grow up, I want to be a watermelon', 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', 'BTBZMqHH6r4Tts7J_aSIgg', { salt: unb64('DGv6ra1nlYgDCS1FRnbzlw'), pair });
  assert.equal(b64(out), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});
test('signaturen kan kontrolleres med den offentlige nøkkelen', async () => {
  const k = await newKeys(), now = Date.UTC(2026, 11, 29), h = await vapid('https://web.push.apple.com/abc', k, 'https://eksempel.no/', now), [, t, pub] = /** @type {RegExpMatchArray} */ (h.match(/^vapid t=([^,]+), k=(.+)$/));
  const [a, b, s] = t.split('.'), claims = JSON.parse(atob(b.replace(/-/g, '+').replace(/_/g, '/')));
  assert.equal(pub, k.pub); assert.equal(claims.aud, 'https://web.push.apple.com'); assert.ok(claims.exp - now / 1000 <= 86400);
  const key = await crypto.subtle.importKey('raw', unb64(pub), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, unb64(s), new TextEncoder().encode(`${a}.${b}`)));
});
