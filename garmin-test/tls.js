// Liten TLS 1.3-klient: AES-128-GCM, P-256, WebCrypto. Nøkkel og innhold forlater aldri telefonen ukryptert.
const S = crypto.subtle, te = new TextEncoder(), td = new TextDecoder();
export const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
const u8 = (...n) => Uint8Array.from(n), u16 = (n) => u8(n >> 8, n & 255), u24 = (n) => u8(n >> 16, (n >> 8) & 255, n & 255);
const v8 = (b) => cat(u8(b.length), b), v16 = (b) => cat(u16(b.length), b), g16 = (b, p) => (b[p] << 8) | b[p + 1], g24 = (b, p) => (b[p] << 16) | g16(b, p + 1);
const eq = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; };
const sha = async (b) => new Uint8Array(await S.digest('SHA-256', b));
const hmac = async (k, d) => new Uint8Array(await S.sign('HMAC', await S.importKey('raw', k.length ? k : new Uint8Array(32), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), d));
const expand = async (secret, label, ctx, len) => (await hmac(secret, cat(u16(len), v8(te.encode('tls13 ' + label)), v8(ctx), u8(1)))).slice(0, len);
const NONE = new Uint8Array(0);

async function keys(secret) {
  const k = await S.importKey('raw', await expand(secret, 'key', NONE, 16), 'AES-GCM', false, ['encrypt', 'decrypt']), iv = await expand(secret, 'iv', NONE, 12); let n = 0;
  const alg = (aad) => { const x = iv.slice(); let c = n++; for (let i = 11; c > 0; i--) { x[i] ^= c & 255; c = Math.floor(c / 256); } return { name: 'AES-GCM', iv: x, additionalData: aad }; };
  return {
    seal: async (type, d) => { const h = cat(u8(23, 3, 3), u16(d.length + 17)); return cat(h, new Uint8Array(await S.encrypt(alg(h), k, cat(d, u8(type))))); },
    open: async (h, d) => { const p = new Uint8Array(await S.decrypt(alg(h), k, d)); let e = p.length - 1; while (e >= 0 && p[e] === 0) e--; if (e < 0) throw new Error('TLS: tom post'); return { type: p[e], data: p.subarray(0, e) }; },
  };
}

// ---- sertifikater
const der = (b, p = 0) => { let l = b[p + 1], h = 2; if (l & 128) { const n = l & 127; if (n < 1 || n > 3) throw new Error('DER'); l = 0; for (let i = 0; i < n; i++) l = l * 256 + b[p + 2 + i]; h += n; } if (p + h + l > b.length) throw new Error('DER'); return { tag: b[p], body: b.subarray(p + h, p + h + l), raw: b.subarray(p, p + h + l), end: p + h + l }; };
const kids = (b) => { const o = []; for (let p = 0; p < b.length;) { const x = der(b, p); o.push(x); p = x.end; } return o; };
const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
const SIG = { '2a864886f70d01010b': ['RSASSA-PKCS1-v1_5', 'SHA-256'], '2a864886f70d01010c': ['RSASSA-PKCS1-v1_5', 'SHA-384'], '2a864886f70d01010d': ['RSASSA-PKCS1-v1_5', 'SHA-512'], '2a8648ce3d040302': ['ECDSA', 'SHA-256'], '2a8648ce3d040303': ['ECDSA', 'SHA-384'] };
const CURVE = { '2a8648ce3d030107': ['P-256', 32], '2b81040022': ['P-384', 48] };
const time = (x) => { const s = td.decode(x.body), y = x.tag === 23 ? (+s.slice(0, 2) < 50 ? '20' : '19') + s : s; return Date.UTC(+y.slice(0, 4), +y.slice(4, 6) - 1, +y.slice(6, 8), +y.slice(8, 10), +y.slice(10, 12), +y.slice(12, 14)); };
export function cert(raw) {
  const [tbs, alg, sig] = kids(der(raw).body), f = kids(tbs.body), o = f[0].tag === 0xa0 ? 1 : 0, val = kids(f[o + 3].body), ext = {};
  const x = f.find((k) => k.tag === 0xa3); if (x) for (const e of kids(der(x.body).body)) { const p = kids(e.body); ext[hex(p[0].body)] = p[p.length - 1].body; }
  const names = ext['551d11'] ? kids(der(ext['551d11']).body).filter((n) => n.tag === 0x82).map((n) => td.decode(n.body).toLowerCase()) : [];
  const bc = ext['551d13'] ? kids(der(ext['551d13']).body)[0] : null;
  return { raw, tbs: tbs.raw, alg: hex(kids(alg.body)[0].body), sig: sig.body.subarray(1), issuer: hex(f[o + 2].raw), subject: hex(f[o + 4].raw), issuerText: td.decode(f[o + 2].raw).replace(/[^\x20-\x7e]+/g, ' '), from: time(val[0]), to: time(val[1]), spki: f[o + 5].raw, names, ca: bc?.tag === 1 && bc.body[0] === 255 };
}
const rawSig = (d, n) => cat(...kids(der(d).body).map((x) => { let b = x.body; while (b.length > n && b[0] === 0) b = b.subarray(1); return cat(new Uint8Array(n - b.length), b); }));
async function check(spki, name, hash, sig, data, salt) {
  const a = kids(kids(der(spki).body)[0].body);
  if (name === 'ECDSA') { const c = CURVE[hex(a[1].body)]; if (!c) throw new Error('ukjent kurve'); return S.verify({ name, hash }, await S.importKey('spki', spki, { name, namedCurve: c[0] }, false, ['verify']), rawSig(sig, c[1]), data); }
  return S.verify(salt ? { name, saltLength: salt } : name, await S.importKey('spki', spki, { name, hash }, false, ['verify']), sig, data);
}
/** Kjeden må gå fra serverens navn til en av rotene vi selv har lagt inn. */
export async function verifyChain(list, host, roots, now = Date.now()) {
  const fit = (n) => n === host || (n.startsWith('*.') && host.slice(host.indexOf('.') + 1) === n.slice(2));
  if (!list[0].names.some(fit)) throw new Error('sertifikat: feil navn');
  const anchors = roots.map(cert);
  for (let i = 0, c = list[0]; i < 6; i++) {
    if (now < c.from || now > c.to) throw new Error('sertifikat: utløpt');
    const root = anchors.find((r) => r.subject === c.issuer), up = root ?? list.find((x) => x !== c && x.ca && x.subject === c.issuer), s = SIG[c.alg];
    if (!up || !s) throw new Error('sertifikat: ukjent utsteder: ' + c.issuerText);
    if (!(await check(up.spki, s[0], s[1], c.sig, c.tbs))) throw new Error('sertifikat: ugyldig signatur');
    if (root) { if (now > root.to) throw new Error('sertifikat: rot utløpt'); return; }
    c = up;
  }
  throw new Error('sertifikat: for lang kjede');
}

/** Kobler til over en vilkårlig bytekanal: {send(bytes), read() -> bytes|null}. roots null = bare for måling, kjeden kontrolleres ikke. */
export async function connect(chan, host, roots) {
  let buf = NONE, log = NONE, hs = NONE, rx = null, tx = null; const info = {};
  const fill = async (n) => { while (buf.length < n) { const d = await chan.read(); if (!d) return false; buf = cat(buf, d); } return true; };
  const record = async () => {
    for (;;) {
      if (!(await fill(5))) return null; const h = buf.slice(0, 5), n = g16(h, 3); if (n > 16640) throw new Error('TLS: for stor post');
      if (!(await fill(5 + n))) return null; const d = buf.slice(5, 5 + n); buf = buf.slice(5 + n);
      if (h[0] === 20) continue; // bare for gamle mellomledd
      const r = rx ? (h[0] === 23 ? await rx.open(h, d) : (() => { throw new Error('TLS: ukryptert post'); })()) : { type: h[0], data: d };
      if (r.type === 21) { if (r.data[1] === 0) return null; throw new Error('TLS: alarm ' + r.data[1]); }
      return r;
    }
  };
  const message = async () => {
    while (hs.length < 4 || hs.length < 4 + g24(hs, 1)) { const r = await record(); if (!r) throw new Error('TLS: brutt under oppsett'); if (r.type !== 22) throw new Error('TLS: uventet post ' + r.type); hs = cat(hs, r.data); }
    const n = 4 + g24(hs, 1), m = hs.slice(0, n); hs = hs.slice(n); return m;
  };
  const kp = await S.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']), pub = new Uint8Array(await S.exportKey('raw', kp.publicKey));
  const ext = (t, b) => cat(u16(t), v16(b)), rnd = (n) => crypto.getRandomValues(new Uint8Array(n)), sid = rnd(32);
  const sigs = [0x0403, 0x0503, 0x0804, 0x0805, 0x0806, 0x0401, 0x0501, 0x0601];
  const body = cat(u8(3, 3), rnd(32), v8(sid), v16(u8(0x13, 1)), u8(1, 0), v16(cat(
    ext(0, v16(cat(u8(0), v16(te.encode(host))))), ext(10, v16(u16(23))), ext(13, v16(cat(...sigs.map(u16)))), ext(16, v16(v8(te.encode('http/1.1')))), ext(43, v8(u8(3, 4))), ext(45, v8(u8(1))), ext(51, v16(cat(u16(23), v16(pub)))))));
  const hello = cat(u8(1), u24(body.length), body); log = hello; chan.send(cat(u8(22, 3, 1), v16(hello)));

  const sh = await message(); if (sh[0] !== 2) throw new Error('TLS: ventet ServerHello');
  if (hex(sh.subarray(6, 38)).startsWith('cf21ad74e59a6111')) throw new Error('TLS: serveren vil ha en annen kurve');
  let p = 38; if (!eq(sh.subarray(p + 1, p + 1 + sh[p]), sid)) throw new Error('TLS 1.3 støttes ikke av serveren'); p += 1 + sh[p]; if (g16(sh, p) !== 0x1301) throw new Error('TLS: annen kryptering'); p += 5;
  let peer = null, v13 = false; while (p < sh.length) { const t = g16(sh, p), n = g16(sh, p + 2), d = sh.subarray(p + 4, p + 4 + n); if (t === 43) v13 = g16(d, 0) === 0x0304; if (t === 51) peer = d.slice(4); p += 4 + n; }
  if (!v13 || !peer) throw new Error('TLS 1.3 støttes ikke av serveren');
  if (hs.length) throw new Error('TLS: rester før kryptering'); log = cat(log, sh);
  const ecdh = new Uint8Array(await S.deriveBits({ name: 'ECDH', public: await S.importKey('raw', peer, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, kp.privateKey, 256));
  const zero = new Uint8Array(32), empty = await sha(NONE), early = await hmac(zero, zero), hsk = await hmac(await expand(early, 'derived', empty, 32), ecdh), th1 = await sha(log);
  const cs = await expand(hsk, 'c hs traffic', th1, 32), ss = await expand(hsk, 's hs traffic', th1, 32); rx = await keys(ss); tx = await keys(cs);

  let chain = [], signed = false;
  for (;;) {
    const m = await message(), d = m.subarray(4);
    if (m[0] === 11) { let q = 1 + d[0] + 3; while (q < d.length) { const n = g24(d, q); chain.push(cert(d.slice(q + 3, q + 3 + n))); q += 3 + n; q += 2 + g16(d, q); } info.chain = chain.map((c) => c.issuerText); info.names = chain[0].names; }
    if (m[0] === 13) throw new Error('TLS: serveren krever klientsertifikat');
    if (m[0] === 15) {
      const data = cat(new Uint8Array(64).fill(32), te.encode('TLS 1.3, server CertificateVerify'), u8(0), await sha(log)), alg = g16(d, 0), sig = d.slice(4, 4 + g16(d, 2)), h = { 0x0403: 'SHA-256', 0x0503: 'SHA-384', 0x0804: 'SHA-256', 0x0805: 'SHA-384', 0x0806: 'SHA-512' }[alg];
      if (!h || !chain.length || !(await check(chain[0].spki, alg >> 8 === 8 ? 'RSA-PSS' : 'ECDSA', h, sig, data, { 0x0804: 32, 0x0805: 48, 0x0806: 64 }[alg]))) throw new Error('TLS: ugyldig signatur');
      signed = true;
    }
    if (m[0] === 20) {
      if (!signed) throw new Error('TLS: serveren beviste ikke hvem den er');
      if (!eq(d, await hmac(await expand(ss, 'finished', NONE, 32), await sha(log)))) throw new Error('TLS: ugyldig avslutning'); log = cat(log, m); break;
    }
    log = cat(log, m);
  }
  if (roots) await verifyChain(chain, host, roots); // før noe hemmelig sendes
  const th2 = await sha(log), master = await hmac(await expand(hsk, 'derived', empty, 32), zero), fin = await hmac(await expand(cs, 'finished', NONE, 32), th2);
  chan.send(cat(u8(20, 3, 3, 0, 1, 1), await tx.seal(22, cat(u8(20), u24(32), fin))));
  tx = await keys(await expand(master, 'c ap traffic', th2, 32)); rx = await keys(await expand(master, 's ap traffic', th2, 32));
  return {
    info,
    write: async (d) => { for (let i = 0; i < d.length; i += 16000) chan.send(await tx.seal(23, d.subarray(i, i + 16000))); },
    read: async () => { for (;;) { const r = await record(); if (!r) return null; if (r.type === 23) return r.data; if (r.type === 22 && r.data[0] === 24) throw new Error('TLS: nøkkelbytte støttes ikke'); } },
  };
}

/** Ett HTTP-kall over kanalen. */
export async function request(chan, host, { method = 'GET', path, headers = {}, roots }) {
  const c = await connect(chan, host, roots);
  const h = { Host: host, 'User-Agent': 'Trainr', Accept: '*/*', 'Accept-Encoding': 'identity', Connection: 'close', ...(method === 'POST' ? { 'Content-Length': '0' } : {}), ...headers };
  await c.write(te.encode(`${method} ${path} HTTP/1.1\r\n${Object.entries(h).map(([k, v]) => { if (/[\r\n]/.test(k + v)) throw new Error('ugyldig felt'); return `${k}: ${v}\r\n`; }).join('')}\r\n`));
  let all = NONE, end = -1, head = {}, status = 0;
  const done = () => { if (end < 0) return false; if (head['content-length']) return all.length >= end + +head['content-length']; return head['transfer-encoding'] === 'chunked' && td.decode(all.subarray(-7)).endsWith('\r\n0\r\n\r\n'); };
  while (!done()) {
    const d = await c.read(); if (!d) break; all = cat(all, d);
    if (end < 0) { const t = new TextDecoder('latin1').decode(all), i = t.indexOf('\r\n\r\n'); if (i >= 0) { end = i + 4; const l = t.slice(0, i).split('\r\n'); status = +l[0].split(' ')[1]; head = Object.fromEntries(l.slice(1).map((x) => [x.slice(0, x.indexOf(':')).toLowerCase(), x.slice(x.indexOf(':') + 1).trim()])); } }
  }
  if (end < 0) throw new Error('HTTP: ikke noe svar');
  let body = all.subarray(end);
  if (head['transfer-encoding'] === 'chunked') { const o = []; for (let p = 0; ;) { let e = p; while (e < body.length && body[e] !== 13) e++; const n = parseInt(td.decode(body.subarray(p, e)), 16); if (!n) break; o.push(body.subarray(e + 2, e + 2 + n)); p = e + 4 + n; } body = cat(...o); }
  return { status, headers: head, body, info: c.info };
}

/** Bytekanal over WebSocket. */
export const overSocket = (url) => new Promise((ok, no) => {
  const ws = new WebSocket(url), q = [], wait = []; let closed = false; ws.binaryType = 'arraybuffer';
  const push = (x) => { const w = wait.shift(); if (w) w(x); else q.push(x); };
  ws.onopen = () => ok({ ws, send: (d) => ws.send(d), read: () => q.length ? Promise.resolve(q.shift()) : closed ? Promise.resolve(null) : new Promise((r) => wait.push(r)), close: () => ws.close() });
  ws.onmessage = (e) => push(typeof e.data === 'string' ? te.encode(e.data) : new Uint8Array(e.data));
  ws.onerror = () => no(new Error('tunnel: kunne ikke koble til')); ws.onclose = () => { closed = true; for (const w of wait.splice(0)) w(null); };
});
